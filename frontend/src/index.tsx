import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { store } from "./store/store";
import App from "./App";
import "./index.scss";

// TẠM THỜI dùng test ID, sau thay bằng Client ID thật
const GOOGLE_CLIENT_ID = "test-client-id";

// Scrollbar auto-hide logic (giống Facebook)
let scrollTimeout: NodeJS.Timeout | null = null;

const handleScroll = () => {
  const html = document.documentElement;
  const body = document.body;
  
  // Thêm class "scrolling" khi đang scroll
  html.classList.add('scrolling');
  body.classList.add('scrolling');
  
  // Xóa timeout cũ nếu có
  if (scrollTimeout) {
    clearTimeout(scrollTimeout);
  }
  
  // Sau 1 giây không scroll thì ẩn scrollbar
  scrollTimeout = setTimeout(() => {
    html.classList.remove('scrolling');
    body.classList.remove('scrolling');
    scrollTimeout = null;
  }, 1000);
};

// Thêm event listener khi DOM ready
if (typeof window !== 'undefined') {
  window.addEventListener('scroll', handleScroll, { passive: true });
  window.addEventListener('wheel', handleScroll, { passive: true });
  window.addEventListener('touchmove', handleScroll, { passive: true });
}

const root = ReactDOM.createRoot(
  document.getElementById("root") as HTMLElement
);

root.render(
  <React.StrictMode>
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <Provider store={store}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </Provider>
    </GoogleOAuthProvider>
  </React.StrictMode>
);
