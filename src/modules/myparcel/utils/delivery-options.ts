const DELIVERY_OPTIONS_BASE_URL = "https://api.myparcel.nl"
export const DELIVERY_OPTIONS_PLATFORM = "belgie"
export const DELIVERY_OPTIONS_PACKAGE_TYPE = "package"

const CACHE_TTL_MS = 5 * 60 * 1000
const deliveryOptionsCache = new Map<string, { expiresAt: number; data: any }>()

const DELIVERY_TYPE_ID_TO_NAME: Record<number, string> = {
  1: "morning",
  2: "standard",
  3: "evening",
  4: "pickup",
  7: "express",
}

const DELIVERY_TYPE_NAME_TO_ID: Record<string, number> = {
  morning: 1,
  standard: 2,
  evening: 3,
  pickup: 4,
  express: 7,
}

type AddressInput = {
  cc: string
  postal_code: string
  city?: string
  street?: string
  number?: string | number | null
}

type DeliveryOptionsParams = AddressInput & {
  carrier: string
  platform?: string
  package_type?: string
  include?: string
  deliverydays_window?: number
}

type PickupParams = DeliveryOptionsParams

export type DeliveryOptionsResult = {
  deliveries: any[]
  pickup_locations: any[]
}

export type DeliverySelection = {
  carrier?: string
  is_pickup?: boolean
  delivery_type?: string | number
  date?: string
  time_frame?: {
    start?: string
    end?: string
  }
  pickup?: {
    location_code?: string | null
    retail_network_id?: string | null
    location_name?: string | null
    address?: {
      cc?: string | null
      city?: string | null
      number?: string | null
      number_suffix?: string | null
      postal_code?: string | null
      street?: string | null
    }
  }
}

function cacheGet(key: string) {
  const entry = deliveryOptionsCache.get(key)
  if (!entry) {
    return undefined
  }
  if (Date.now() > entry.expiresAt) {
    deliveryOptionsCache.delete(key)
    return undefined
  }
  return entry.data
}

function cacheSet(key: string, data: any) {
  deliveryOptionsCache.set(key, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    data,
  })
}

function buildQuery(params: Record<string, string | number | boolean | undefined | null>) {
  const query = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") {
      return
    }
    query.set(key, String(value))
  })
  return query
}

async function publicJsonRequest(path: string, params: Record<string, any>) {
  const query = buildQuery(params)
  const url = `${DELIVERY_OPTIONS_BASE_URL}${path}?${query.toString()}`
  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json;version=2.0",
      "User-Agent": "medusa-myparcel",
    },
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`MyParcel delivery options request failed (${response.status}): ${text}`)
  }

  return response.json()
}

function normalizeResponse(raw: any): { deliveries: any[]; pickup_locations: any[] } {
  const data = raw?.data ?? raw ?? {}
  const deliveries = data.deliveries || data.delivery || []
  const pickup_locations = data.pickup_locations || data.pickup || []
  return { deliveries: Array.isArray(deliveries) ? deliveries : [], pickup_locations: Array.isArray(pickup_locations) ? pickup_locations : [] }
}

export function normalizeDeliveryType(input?: string | number | null) {
  if (typeof input === "number") {
    return DELIVERY_TYPE_ID_TO_NAME[input]
  }
  if (typeof input === "string") {
    return input.toLowerCase()
  }
  return undefined
}

export function normalizeDeliveryTypeId(input?: string | number | null) {
  if (typeof input === "number") {
    return input
  }
  if (typeof input === "string") {
    return DELIVERY_TYPE_NAME_TO_ID[input.toLowerCase()]
  }
  return undefined
}

export async function fetchDeliveryOptions(params: DeliveryOptionsParams): Promise<DeliveryOptionsResult> {
  const payload: DeliveryOptionsParams = {
    platform: DELIVERY_OPTIONS_PLATFORM,
    package_type: DELIVERY_OPTIONS_PACKAGE_TYPE,
    include: "shipment_options",
    ...params,
  }
  const cacheKey = `delivery_options:${JSON.stringify(payload)}`
  const cached = cacheGet(cacheKey)
  if (cached) {
    return cached
  }

  const raw = await publicJsonRequest("/delivery_options", payload)
  const normalized = normalizeResponse(raw)
  cacheSet(cacheKey, normalized)
  return normalized
}

export async function fetchPickupLocations(params: PickupParams): Promise<DeliveryOptionsResult> {
  const payload: PickupParams = {
    platform: DELIVERY_OPTIONS_PLATFORM,
    package_type: DELIVERY_OPTIONS_PACKAGE_TYPE,
    ...params,
  }
  const cacheKey = `pickup_locations:${JSON.stringify(payload)}`
  const cached = cacheGet(cacheKey)
  if (cached) {
    return cached
  }

  const raw = await publicJsonRequest("/pickup_locations", payload)
  const normalized = normalizeResponse(raw)
  cacheSet(cacheKey, normalized)
  return normalized
}
