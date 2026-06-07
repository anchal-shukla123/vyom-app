import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as Location from 'expo-location';
import authService from '@/services/api/authService';
import { useAuthStore } from '@/store/authStore';

export interface BuyerLocation {
  latitude: number;
  longitude: number;
  address?: string | null;
}

const getBrowserGeolocation = () =>
  typeof navigator !== 'undefined' && 'geolocation' in navigator
    ? navigator.geolocation
    : null;

export function useBuyerLocation() {
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const [location, setLocation] = useState<BuyerLocation | null>(() => {
    if (user?.latitude !== null && user?.latitude !== undefined && user?.longitude !== null && user?.longitude !== undefined) {
      return {
        latitude: user.latitude,
        longitude: user.longitude,
        address: user.address ?? user.city ?? null,
      };
    }
    return null;
  });
  const [loading, setLoading] = useState(false);

  const requestLocation = useCallback(() => {
    if (Platform.OS !== 'web') {
      setLoading(true);
      Location.requestForegroundPermissionsAsync()
        .then(async ({ status }) => {
          if (status !== 'granted') return null;
          const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          const places = await Location.reverseGeocodeAsync(position.coords).catch(() => []);
          const place = places[0];
          const address = place
            ? [place.name, place.street, place.city, place.region].filter(Boolean).join(', ')
            : user?.address ?? user?.city ?? null;
          return {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            address,
            city: place?.city ?? user?.city ?? null,
          };
        })
        .then(async (next) => {
          if (!next) return;
          setLocation(next);
          try {
            const response = await authService.updateLocation(next);
            if (response?.data?.user) setUser(response.data.user);
          } catch {
            // Location still helps local recommendations even if persistence fails.
          }
        })
        .finally(() => setLoading(false));
      return;
    }

    const geo = getBrowserGeolocation();
    if (!geo) return;

    setLoading(true);
    geo.getCurrentPosition(
      async (position) => {
        const next = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          address: user?.address ?? user?.city ?? null,
        };
        setLocation(next);

        try {
          const response = await authService.updateLocation(next);
          if (response?.data?.user) setUser(response.data.user);
        } catch {
          // Location still helps local recommendations even if persistence fails.
        } finally {
          setLoading(false);
        }
      },
      () => setLoading(false),
      { enableHighAccuracy: true, maximumAge: 10 * 60 * 1000, timeout: 8000 }
    );
  }, [setUser, user?.address, user?.city]);

  useEffect(() => {
    if (!location) requestLocation();
  }, [location, requestLocation]);

  return { location, loading, requestLocation };
}
