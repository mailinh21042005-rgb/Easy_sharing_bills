"use client";

import { useEffect, useState } from "react";
import {
  Cloud,
  CloudRain,
  MapPin,
  RefreshCw,
  Sparkles,
  Sun,
} from "pulsoicon-react";

type WeatherType = "sunny" | "cloudy" | "rain";

interface WeatherData {
  temperature: number;
  code: number;
  location: string;
}

const WEATHER_MEDIA: Record<WeatherType, string> = {
  sunny: "/weather/sunny.mp4",
  cloudy: "/weather/cloudy.mp4",
  rain: "/weather/rain.mp4",
};

const FALLBACK_MEDIA = "/weather/default.mp4";

function getWeatherInfo(code: number): {
  label: string;
  type: WeatherType;
} {
  if (code === 0 || code === 1) {
    return {
      label: "Trời nắng đẹp",
      type: "sunny",
    };
  }
  if (code >= 51 || (code >= 80 && code <= 99)) {
    return {
      label: "Có mưa rào",
      type: "rain",
    };
  }
  return {
    label: "Nhiều mây dịu mát",
    type: "cloudy",
  };
}

export default function WeatherWidget() {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLocating, setIsLocating] = useState(false);
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});

  const fetchWeather = async (lat: number, lon: number, location: string) => {
    try {
      const res = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&timezone=auto`
      );
      if (!res.ok) throw new Error("Weather fetch failed");
      const data = await res.json();
      setWeather({
        temperature: Math.round(data.current.temperature_2m),
        code: Number(data.current.weather_code),
        location,
      });
    } catch {
      setWeather({
        temperature: 29,
        code: 2,
        location,
      });
    } finally {
      setIsLoading(false);
      setIsLocating(false);
    }
  };

  useEffect(() => {
    fetchWeather(10.8231, 106.6297, "TP. Hồ Chí Minh");
  }, []);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        fetchWeather(
          pos.coords.latitude,
          pos.coords.longitude,
          "Vị trí của bạn"
        );
      },
      () => {
        setIsLocating(false);
      },
      { timeout: 6000 }
    );
  };

  const info = getWeatherInfo(weather?.code ?? 2);
  const primarySrc = WEATHER_MEDIA[info.type];
  const displaySrc = !failedSrcs[primarySrc]
    ? primarySrc
    : !failedSrcs[FALLBACK_MEDIA]
      ? FALLBACK_MEDIA
      : null;

  return (
    <div className="hud-card flex h-full flex-col gap-4 rounded-3xl p-5 sm:p-6">
      {/* Hàng 1: Địa chỉ + nút định vị lại */}
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
          <MapPin size={14} className="text-[var(--primary)]" />
          <span>{weather?.location ?? "Đang định vị..."}</span>
        </span>

        <button
          type="button"
          onClick={handleUseMyLocation}
          disabled={isLocating}
          title="Cập nhật theo vị trí hiện tại"
          aria-label="Cập nhật thời tiết theo vị trí hiện tại"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--primary)] disabled:opacity-50"
        >
          <RefreshCw size={14} className={isLocating ? "animate-spin" : ""} />
        </button>
      </div>

      {/* Hàng 2: Nhiệt độ + Trạng thái thời tiết */}
      {isLoading ? (
        <div className="h-[62px] animate-pulse rounded-2xl bg-[var(--surface-soft)]" />
      ) : (
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-4xl font-bold tracking-tight text-[var(--text)]">
              {weather?.temperature}°C
            </p>
            <p className="mt-0.5 text-sm font-medium text-[var(--primary)]">
              {info.label}
            </p>
          </div>

          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--icon-background)] text-[var(--icon-color)]">
            {info.type === "sunny" && <Sun size={24} />}
            {info.type === "cloudy" && <Cloud size={24} />}
            {info.type === "rain" && <CloudRain size={24} />}
          </div>
        </div>
      )}

      {/* Hàng 3: Video thời tiết tự giãn đầy theo chiều cao cột */}
      {isLoading ? (
        <div className="min-h-[180px] w-full flex-1 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)]" />
      ) : displaySrc ? (
        <div className="relative min-h-[180px] w-full flex-1 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)]">
          <video
            key={displaySrc}
            src={displaySrc}
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            aria-label={info.label}
            onError={() =>
              setFailedSrcs((prev) => ({ ...prev, [displaySrc]: true }))
            }
            className="h-full w-full object-cover"
          />
        </div>
      ) : (
        <div className="flex min-h-[180px] w-full flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-soft)] px-3 text-center">
          <Sparkles size={16} className="mb-1 text-[var(--primary)]" />
          <p className="text-[11px] font-medium text-[var(--text-muted)]">
            Thêm video vào{" "}
            <code className="text-[var(--primary)]">public{primarySrc}</code>
          </p>
        </div>
      )}
    </div>
  );
}