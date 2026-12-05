import React from "react";
import { Clock, MapPin, DollarSign, ArrowRight } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { useSiteConfig } from "../context/SiteConfigContext";

export default function Hero({ onExploreMenu }) {
  const { isDark } = useTheme();
  const { settings, business } = useSiteConfig();

  return (
    <section className="pt-6 pb-8 sm:pt-10 sm:pb-12 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          className={`rounded-3xl border p-5 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center ${
            isDark
              ? "bg-zinc-900/90 border-zinc-800"
              : "bg-white border-zinc-200 shadow-sm"
          }`}
        >
          {/* Left Column Text */}
          <div className="lg:col-span-7 space-y-4 text-center lg:text-left">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                isDark
                  ? "bg-orange-500/10 border-orange-500/30 text-orange-400"
                  : "bg-orange-50 border-orange-200 text-orange-700"
              }`}
            >
              Pedidos online · Delivery directo
            </span>

            <h1
              className={`text-3xl sm:text-4xl lg:text-5xl font-black leading-tight tracking-tight ${
                isDark ? "text-white" : "text-zinc-900"
              }`}
            >
              {settings.hero_title || "Sabores Especiales"}{" "}
              <span className="gradient-text-orange">
                {settings.hero_highlight || "Directo a tu Puerta"}
              </span>
            </h1>

            <p
              className={`text-sm max-w-xl mx-auto lg:mx-0 leading-relaxed ${
                isDark ? "text-zinc-300" : "text-zinc-600"
              }`}
            >
              {settings.hero_subtitle ||
                "Personaliza cada producto a tu gusto, marca tu ubicación en el mapa, elige tu moneda y recibe confirmación directa en cocina."}
            </p>

            {/* Simple Feature Chips */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 pt-1">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold ${
                  isDark
                    ? "bg-zinc-950 border-zinc-800 text-zinc-300"
                    : "bg-zinc-50 border-zinc-200 text-zinc-700"
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-orange-500" />
                Entrega rápida
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold ${
                  isDark
                    ? "bg-zinc-950 border-zinc-800 text-zinc-300"
                    : "bg-zinc-50 border-zinc-200 text-zinc-700"
                }`}
              >
                <MapPin className="w-3.5 h-3.5 text-amber-500" />
                Ubicación GPS
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold ${
                  isDark
                    ? "bg-zinc-950 border-zinc-800 text-zinc-300"
                    : "bg-zinc-50 border-zinc-200 text-zinc-700"
                }`}
              >
                <DollarSign className="w-3.5 h-3.5 text-emerald-500" />
                USD · COP · VES
              </span>
            </div>

            {/* Primary CTA */}
            <div className="pt-2">
              <button
                type="button"
                onClick={onExploreMenu}
                className="w-full sm:w-auto bg-gradient-to-r from-orange-600 to-amber-500 text-white font-bold text-sm px-7 py-3.5 rounded-2xl shadow-md inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-95 active:opacity-90 min-h-[46px]"
              >
                <span>Ver el Menú</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Column Clean Image */}
          <div className="lg:col-span-5">
            <div className="relative h-52 sm:h-64 lg:h-80 w-full rounded-2xl overflow-hidden border border-zinc-800/30">
              <img
                src={settings.hero_image_url || "/images/hotdog_hero.png"}
                alt={business.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-3 right-3 text-white">
                <span className="text-sm font-bold block leading-tight">
                  {business.name}
                </span>
                {business.tagline && (
                  <span className="text-xs text-zinc-200 line-clamp-1">
                    {business.tagline}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
