const uuid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
export function validFeedQuery(
  resource: string,
  id: string | undefined,
  q: URLSearchParams,
) {
  const listing = resource === "listings";
  if (!listing && resource !== "buy-requests")
    return !id && ["types", "cities"].includes(resource) && !q.size;
  if (id && !uuid.test(id)) return false;
  for (const [key, value] of q) {
    if (q.getAll(key).length !== 1 || (id && !(listing && key === "near")))
      return false;
    switch (key) {
      case "near": {
        if (!/^\d{2}(?:\.\d+)?,\d{2}(?:\.\d+)?$/.test(value)) return false;
        const [lat, lng] = value.split(",").map(Number);
        if (lat < 16 || lat > 33 || lng < 34 || lng > 56) return false;
        break;
      }
      case "typeId":
        if (!uuid.test(value)) return false;
        break;
      case "q":
        if (!listing) return false;
        if (value.trim().length < 2 || value.length > 50) return false;
        break;
      case "city":
        if (value.trim().length < 2 || value.length > 50) return false;
        break;
      case "cursor":
        if (!/^[A-Za-z0-9+/=_-]{1,512}$/.test(value)) return false;
        break;
      case "sort":
        if (
          ![
            "nearest",
            "newest",
            ...(listing ? ["price_asc", "price_desc"] : []),
          ].includes(value) ||
          (value === "nearest" && !q.has("near"))
        )
          return false;
        break;
      case "deliveryAvailable":
        if (!listing || value !== "true") return false;
        break;
      case "priceMin":
      case "priceMax":
      case "limit":
        if (
          !/^\d+$/.test(value) ||
          !Number.isSafeInteger(+value) ||
          +value < 1 ||
          (key === "limit" ? +value > 50 : !listing)
        )
          return false;
        break;
      default:
        return false;
    }
  }
  return Number(q.get("priceMin")) <= Number(q.get("priceMax") ?? Infinity);
}
