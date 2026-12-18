import { reverseGeocode } from "../lib/reverseGeocode";

export type CapturedLocation = {
  latitude: number;
  longitude: number;
  accuracy_meters: number;
  address_line: string | null;
  address_area: string | null;
};

function geolocationErrorMessage(err: GeolocationPositionError): string {
  switch (err.code) {
    case err.PERMISSION_DENIED:
      return "Location access was denied. You can type the location instead.";
    case err.POSITION_UNAVAILABLE:
      return "Your location could not be determined right now. You can type the location instead.";
    case err.TIMEOUT:
      return "Timed out getting your location. Try again or type the location instead.";
    default:
      return "Could not get your location.";
  }
}

/** One real GPS read plus one real reverse-geocode. Never fabricates anything. */
export async function captureLocation(): Promise<CapturedLocation> {
  if (!("geolocation" in navigator)) {
    throw new Error("This browser does not support location. You can type the location instead.");
  }
  let position: GeolocationPosition;
  try {
    position = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 10_000 });
    });
  } catch (err) {
    throw new Error(err instanceof GeolocationPositionError ? geolocationErrorMessage(err) : "Could not get your location.");
  }
  const address = await reverseGeocode(position.coords.latitude, position.coords.longitude);
  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracy_meters: position.coords.accuracy,
    address_line: address?.primary ?? null,
    address_area: address?.secondary ?? null,
  };
}
