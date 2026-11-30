import React, { useState } from "react";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider, useCart } from "./context/CartContext";
import { CurrencyProvider, useCurrency } from "./context/CurrencyContext";
import { ThemeProvider, useTheme } from "./context/ThemeContext";
import { OrdersProvider, useOrders } from "./context/OrdersContext";
import { SiteConfigProvider, useSiteConfig } from "./context/SiteConfigContext";
import { ShoppingBag } from "lucide-react";

import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import MenuSection from "./components/MenuSection";
import CartDrawer from "./components/CartDrawer";
import CheckoutModal from "./components/CheckoutModal";
import ItemModal from "./components/ItemModal";
import AuthModal from "./components/AuthModal";
import OrderTracker from "./components/OrderTracker";
import MyOrdersModal from "./components/MyOrdersModal";
import AdminAlertToasts from "./components/AdminAlertToasts";
import AdminDashboard from "./components/AdminDashboard";
import Footer from "./components/Footer";

function MainApp() {
  const { isDark } = useTheme();
  const { settings, activePreset, isCustomBg } = useSiteConfig();
  const { totalItemsCount, subtotalUsd, isCartOpen, setIsCartOpen } = useCart();
  const { formatPrice } = useCurrency();
  const { isMyOrdersOpen, setIsMyOrdersOpen } = useOrders();

  const [viewMode, setViewMode] = useState("menu"); // 'menu' or 'kitchen'
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [activeTrackerOrder, setActiveTrackerOrder] = useState(null);
  const [itemModalConfig, setItemModalConfig] = useState(null);

  const handleExploreMenu = () => {
    setViewMode("menu");
    const menuEl = document.getElementById("menu");
    if (menuEl) {
      menuEl.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleOrderSuccess = (order) => {
    setIsCheckoutOpen(false);
    setActiveTrackerOrder(order);
  };

  const wrapperBackgroundStyle = isCustomBg
    ? {
        backgroundImage: `linear-gradient(rgba(10, 14, 24, ${
          settings.background_overlay_opacity ?? 0.72
        }), rgba(10, 14, 24, ${
          settings.background_overlay_opacity ?? 0.72
        })), url(${settings.custom_background_url})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
      }
    : {
        background: activePreset?.pageBackground,
      };

  return (
    <div
      style={wrapperBackgroundStyle}
      className={`min-h-screen flex flex-col justify-between selection:bg-sky-400 selection:text-white transition-colors duration-300 ${
        isDark ? "text-slate-100" : "text-[#0a1628]"
      }`}
    >
      {/* Navbar */}
      <Navbar viewMode={viewMode} setViewMode={setViewMode} />

      {/* Global real-time admin order alerts */}
      <AdminAlertToasts
        viewMode={viewMode}
        onOpenAdmin={() => setViewMode("kitchen")}
      />

      {/* Main Content */}
      <main className="flex-1">
        {viewMode === "menu" ? (
          <>
            <Hero onExploreMenu={handleExploreMenu} />
            <MenuSection
              onSelectItem={(item) =>
                setItemModalConfig({ item, mode: "add", editingCartItemId: null })
              }
            />
          </>
        ) : (
          <AdminDashboard />
        )}
      </main>

      {/* Footer */}
      <Footer />

      {/* Floating Bottom Cart Bar for Mobile Phones (only when no modal is active) */}
      {totalItemsCount > 0 &&
        viewMode === "menu" &&
        !isCartOpen &&
        !isCheckoutOpen &&
        !activeTrackerOrder &&
        !isMyOrdersOpen &&
        !itemModalConfig && (
          <div className="sm:hidden fixed bottom-4 left-4 right-4 z-40">
            <button
              onClick={() => setIsCartOpen(true)}
              className="w-full bg-gradient-to-r from-orange-600 via-amber-500 to-red-600 text-white font-black py-3.5 px-5 rounded-2xl shadow-2xl shadow-orange-600/40 flex items-center justify-between transition active:scale-95 border border-orange-300/40 min-h-[48px]"
            >
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 bg-white text-orange-600 rounded-full font-black text-xs flex items-center justify-center shadow">
                  {totalItemsCount}
                </div>
                <span className="text-xs uppercase tracking-wide flex items-center gap-1.5 font-extrabold">
                  <ShoppingBag className="w-4 h-4" />
                  <span>Ver Mi Pedido</span>
                </span>
              </div>
              <span className="text-sm font-black tracking-tight">
                {formatPrice(subtotalUsd)} →
              </span>
            </button>
          </div>
        )}

      {/* Global Modals & Drawers */}
      {itemModalConfig?.item && (
        <ItemModal
          item={itemModalConfig.item}
          mode={itemModalConfig.mode}
          editingCartItemId={itemModalConfig.editingCartItemId}
          onClose={() => setItemModalConfig(null)}
        />
      )}

      <CartDrawer
        onProceedToCheckout={() => setIsCheckoutOpen(true)}
        onEditCartItem={(cartItem) =>
          setItemModalConfig({
            item: cartItem,
            mode: "edit",
            editingCartItemId: cartItem.cartItemId,
          })
        }
        onDuplicateCartItem={(cartItem) =>
          setItemModalConfig({
            item: cartItem,
            mode: "duplicate",
            editingCartItemId: null,
          })
        }
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        onOrderSuccess={handleOrderSuccess}
      />

      <AuthModal />

      <MyOrdersModal
        isOpen={isMyOrdersOpen}
        onClose={() => setIsMyOrdersOpen(false)}
        onSelectOrderForTracker={(order) => setActiveTrackerOrder(order)}
      />

      <OrderTracker
        order={activeTrackerOrder}
        onClose={() => setActiveTrackerOrder(null)}
        onOrderSelect={(newOrder) => setActiveTrackerOrder(newOrder)}
      />
    </div>
  );
}

export default function App() {
  return (
    <SiteConfigProvider>
      <ThemeProvider>
        <AuthProvider>
          <OrdersProvider>
            <CurrencyProvider>
              <CartProvider>
                <MainApp />
              </CartProvider>
            </CurrencyProvider>
          </OrdersProvider>
        </AuthProvider>
      </ThemeProvider>
    </SiteConfigProvider>
  );
}
