import React, { useState, useEffect, useCallback } from 'react';
import { Plus, UtensilsCrossed } from 'lucide-react';
import { io } from 'socket.io-client';
import { useCurrency } from '../context/CurrencyContext';
import { useTheme } from '../context/ThemeContext';

export default function MenuSection({ onSelectItem }) {
  const { formatPrice } = useCurrency();
  const { isDark } = useTheme();
  const [categories, setCategories] = useState(['Todos']);
  const [activeCategory, setActiveCategory] = useState('Todos');
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchMenu = useCallback(async () => {
    try {
      const catParam = activeCategory !== 'Todos' ? `?category=${encodeURIComponent(activeCategory)}` : '';
      const res = await fetch(`/api/menu${catParam}`);
      const data = await res.json();
      if (Array.isArray(data.categories)) {
        setCategories(data.categories);
        if (activeCategory !== 'Todos' && !data.categories.includes(activeCategory)) {
          setActiveCategory('Todos');
        }
      }
      if (Array.isArray(data.items)) setMenuItems(data.items);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [activeCategory]);

  useEffect(() => {
    setLoading(true);
    fetchMenu();
  }, [fetchMenu]);

  useEffect(() => {
    const socket = io('/');
    socket.on('menu_updated', () => {
      fetchMenu();
    });
    return () => {
      socket.disconnect();
    };
  }, [fetchMenu]);

  return (
    <section id="menu" className="py-4 sm:py-8 relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-orange-500 block mb-0.5">
            Catálogo
          </span>
          <h2 className={`text-2xl sm:text-3xl font-black ${isDark ? 'text-white' : 'text-zinc-900'}`}>
            Menú Disponible
          </h2>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none">
          {categories.map((cat) => {
            const isActive = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors flex items-center gap-1.5 flex-shrink-0 ${
                  isActive
                    ? 'bg-gradient-to-r from-orange-600 to-amber-500 text-white shadow-sm'
                    : isDark
                      ? 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white'
                      : 'bg-white border border-zinc-300 text-zinc-700 hover:text-zinc-900'
                }`}
              >
                {cat === 'Perros Calientes' && <span>🌭</span>}
                {cat === 'Hamburguesas' && <span>🍔</span>}
                {cat === 'Pizzas' && <span>🍕</span>}
                {cat === 'Bebidas' && <span>🥤</span>}
                {cat === 'Combos' && <span>💥</span>}
                {cat === 'Postres' && <span>🍰</span>}
                <span>{cat}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Menu Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className={`h-72 rounded-2xl border ${
                isDark ? 'bg-zinc-900/60 border-zinc-800' : 'bg-zinc-100 border-zinc-200'
              }`}
            />
          ))}
        </div>
      ) : menuItems.length === 0 ? (
        <div
          className={`text-center py-12 rounded-2xl border ${
            isDark ? 'bg-zinc-950/80 border-zinc-800 text-zinc-400' : 'bg-white border-zinc-200 text-zinc-600'
          }`}
        >
          <UtensilsCrossed className="w-9 h-9 mx-auto mb-2 text-orange-500 opacity-80" />
          <p className="text-sm font-bold">No hay productos disponibles en esta categoría por ahora.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {menuItems.map((item) => (
            <div
              key={item.id}
              className={`rounded-2xl overflow-hidden flex flex-col border transition-colors duration-150 ${
                isDark
                  ? 'bg-zinc-950 border-zinc-800 hover:border-orange-500/60'
                  : 'bg-white border-zinc-200 hover:border-orange-400 shadow-sm'
              }`}
            >
              {/* Item Image */}
              <div className="relative h-44 sm:h-48 w-full overflow-hidden bg-zinc-900 flex-shrink-0">
                <img
                  src={item.image_url}
                  alt={item.name}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />

                {item.badge && (
                  <span className="absolute top-2.5 left-2.5 bg-orange-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-sm">
                    {item.badge}
                  </span>
                )}

                <div className="absolute bottom-2.5 right-2.5 bg-black/85 px-2.5 py-1 rounded-lg border border-zinc-700/80">
                  <span className="text-amber-400 font-black text-sm">{formatPrice(item.price_usd)}</span>
                </div>
              </div>

              {/* Item Details */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <h3
                    className={`font-bold text-base leading-snug ${
                      isDark ? 'text-white' : 'text-zinc-900'
                    }`}
                  >
                    {item.name}
                  </h3>
                  <p
                    className={`text-xs line-clamp-2 leading-relaxed mt-1 ${
                      isDark ? 'text-zinc-400' : 'text-zinc-600'
                    }`}
                  >
                    {item.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => (onSelectItem ? onSelectItem(item) : null)}
                  className={`w-full font-bold py-2.5 px-4 rounded-xl flex items-center justify-center gap-1.5 text-xs transition-colors min-h-[42px] ${
                    isDark
                      ? 'bg-zinc-900 hover:bg-orange-600 hover:text-white border border-zinc-700 text-orange-400'
                      : 'bg-orange-50 hover:bg-orange-600 hover:text-white border border-orange-200 text-orange-700'
                  }`}
                >
                  <Plus className="w-4 h-4" />
                  <span>Personalizar y Agregar</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
