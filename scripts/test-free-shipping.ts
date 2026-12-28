import type { Logger } from "@medusajs/framework/types"
import { MyParcelFulfillmentService } from "../src/providers/myparcel-fulfillment/service"

const logger = {
  warn: (message: string) => {
    console.warn(message)
  },
} as unknown as Logger

const assertEqual = (label: string, actual: unknown, expected: unknown) => {
  if (actual !== expected) {
    throw new Error(`${label} failed: expected ${String(expected)}, got ${String(actual)}`)
  }
}

const run = async () => {
  const service = new MyParcelFulfillmentService({ logger })
  const optionData = {
    fallback_prices: { standard: 500 },
    free_shipping_thresholds: { NL: 10000 },
  }

  const baseContext = {
    shipping_address: { country_code: "nl" },
  }

  const priceBelow = await service.calculatePrice(
    optionData,
    {},
    {
      ...baseContext,
      item_total: 75,
    }
  )
  assertEqual("below threshold price", priceBelow.calculated_amount, 5)

  const priceAbove = await service.calculatePrice(
    optionData,
    {},
    {
      ...baseContext,
      item_total: 150,
    }
  )
  assertEqual("above threshold price", priceAbove.calculated_amount, 0)

  const priceFromItems = await service.calculatePrice(
    optionData,
    {},
    {
      ...baseContext,
      items: [{ item_total: 60 }, { item_total: 55 }],
    }
  )
  assertEqual("items total threshold price", priceFromItems.calculated_amount, 0)

  // Pricing a chosen delivery option must not call MyParcel: it runs on every
  // cart change and used to hold up checkout for seconds.
  globalThis.fetch = (() => {
    throw new Error("calculatePrice made a network request")
  }) as typeof fetch
  const pickupOption = {
    fallback_prices: { standard: 500 },
    fallback_prices_by_carrier: { bpost: { standard: 650, pickup: 450 } },
  }
  const fullAddress = {
    shipping_address: {
      country_code: "be",
      postal_code: "3600",
      city: "Genk",
      address_1: "Teststraat 1",
    },
    item_total: 20,
  }
  const pickup = await service.calculatePrice(
    pickupOption,
    { myparcel: { carrier: "bpost", is_pickup: true, delivery_type: "pickup" } },
    fullAddress
  )
  assertEqual("pickup price", pickup.calculated_amount, 4.5)
  const home = await service.calculatePrice(
    pickupOption,
    { myparcel: { carrier: "bpost", delivery_type: "standard" } },
    fullAddress
  )
  assertEqual("home delivery price", home.calculated_amount, 6.5)
}

run()
  .then(() => {
    console.log("free-shipping test: ok")
  })
  .catch((error) => {
    console.error("free-shipping test: failed")
    console.error(error)
    process.exit(1)
  })
