(() => {
  "use strict";

  const body = document.body;
  body.classList.add("has-js");
  const header = document.querySelector("[data-header]");
  const menu = document.querySelector("[data-mobile-menu]");
  const menuToggle = document.querySelector("[data-menu-toggle]");
  const menuClose = document.querySelector("[data-menu-close]");
  const currentPage = body.dataset.page;
  const focusableIn = (container) => [...container.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
    .filter((element) => element.getClientRects().length > 0);
  const keepFocusInside = (container, event) => {
    if (event.key !== "Tab") return;
    const focusable = focusableIn(container);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!container.contains(document.activeElement)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    } else if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const syncHeader = () => {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 30);
  };
  syncHeader();
  window.addEventListener("scroll", syncHeader, { passive: true });

  document.querySelectorAll("[data-nav]").forEach((link) => {
    if (link.dataset.nav === currentPage) link.setAttribute("aria-current", "page");
  });

  const setMenu = (open) => {
    if (!menu || !menuToggle) return;
    if (menu.classList.contains("is-open") === open) return;
    menu.inert = !open;
    menu.classList.toggle("is-open", open);
    menu.setAttribute("aria-hidden", String(!open));
    menuToggle.setAttribute("aria-expanded", String(open));
    body.classList.toggle("menu-open", open);
    if (open) menuClose?.focus();
    else menuToggle.focus();
  };

  if (menu) menu.inert = true;
  menuToggle?.addEventListener("click", () => setMenu(!menu?.classList.contains("is-open")));
  menuClose?.addEventListener("click", () => setMenu(false));
  menu?.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (event) => {
    if (menu?.classList.contains("is-open")) {
      if (event.key === "Escape") setMenu(false);
      else keepFocusInside(menu, event);
    }
  });

  const revealItems = document.querySelectorAll("[data-reveal]");
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  } else {
    const observer = new IntersectionObserver((entries, instance) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        instance.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.08 });
    revealItems.forEach((item) => observer.observe(item));
  }

  document.querySelectorAll("[data-year]").forEach((node) => { node.textContent = new Date().getFullYear(); });

  const availabilityForm = document.querySelector("[data-availability-form]");
  if (availabilityForm) {
    const checkinInput = availabilityForm.elements.checkin;
    const checkoutInput = availabilityForm.elements.checkout;
    const availabilityError = availabilityForm.querySelector("[data-availability-error]");
    const bookingBaseUrl = "https://www.booking.com/hotel/np/noble-inn.html?aid=304142&label=gen173nr-10CAsoqwFCCW5vYmxlLWlubkgzWARoqwGIAQGYATO4ARfIAQzYAQPoAQH4AQGIAgGoAgG4Apzap9cGwAIB0gIkNThlM2U1ZDQtMzkwZi00YjY1LThiZDktNGY3NGI3YzFjOTM32AIB4AIB";

    const toIsoDate = (date) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
    const addDays = (value, days) => {
      const [year, month, day] = value.split("-").map(Number);
      const date = new Date(year, month - 1, day + days);
      return toIsoDate(date);
    };
    const today = toIsoDate(new Date());
    checkinInput.min = today;
    checkinInput.value = today;
    checkoutInput.min = addDays(today, 1);
    checkoutInput.value = addDays(today, 1);

    checkinInput.addEventListener("change", () => {
      const earliestCheckout = checkinInput.value ? addDays(checkinInput.value, 1) : addDays(today, 1);
      checkoutInput.min = earliestCheckout;
      if (checkoutInput.value && checkoutInput.value < earliestCheckout) checkoutInput.value = earliestCheckout;
      availabilityError.hidden = true;
    });
    checkoutInput.addEventListener("change", () => { availabilityError.hidden = true; });

    availabilityForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (checkoutInput.value <= checkinInput.value) {
        availabilityError.hidden = false;
        checkoutInput.focus();
        return;
      }

      const formData = new FormData(availabilityForm);
      const bookingUrl = new URL(bookingBaseUrl);
      const adults = formData.get("group_adults");
      const children = formData.get("group_children");
      const rooms = formData.get("no_rooms");
      const searchParameters = {
        checkin: formData.get("checkin"),
        checkout: formData.get("checkout"),
        dest_id: "-1022488",
        dest_type: "city",
        group_adults: adults,
        group_children: children,
        no_rooms: rooms,
        req_adults: adults,
        req_children: children,
        type: "total",
        ucfs: "1"
      };
      Object.entries(searchParameters).forEach(([key, value]) => bookingUrl.searchParams.set(key, value));
      if (children === "0") bookingUrl.searchParams.set("room1", Array.from({ length: Number(adults) }, () => "A").join(","));
      window.open(bookingUrl.toString(), "_blank", "noopener,noreferrer");
    });
  }

  const lightbox = document.querySelector("[data-lightbox]");
  const lightboxImage = document.querySelector("[data-lightbox-image]");
  const lightboxCaption = document.querySelector("[data-lightbox-caption]");
  const galleryItems = [...document.querySelectorAll("[data-gallery-item]")];
  let activeIndex = 0;

  let lightboxTrigger = null;
  if (lightbox) lightbox.inert = true;

  const updateLightbox = () => {
    const item = galleryItems[activeIndex];
    if (!item || !lightboxImage) return;
    const thumbnail = item.querySelector("img");
    if (thumbnail?.width && thumbnail?.height) {
      lightboxImage.width = thumbnail.width;
      lightboxImage.height = thumbnail.height;
    }
    lightboxImage.src = item.dataset.image;
    lightboxImage.alt = thumbnail?.alt || item.dataset.caption || "Hotel Noble Inn image";
    if (lightboxCaption) lightboxCaption.textContent = item.dataset.caption || "";
  };

  const closeLightbox = () => {
    if (!lightbox?.classList.contains("is-open")) return;
    lightbox?.classList.remove("is-open");
    lightbox?.setAttribute("aria-hidden", "true");
    if (lightbox) lightbox.inert = true;
    body.classList.remove("menu-open");
    lightboxTrigger?.focus();
  };

  galleryItems.forEach((item, index) => item.addEventListener("click", () => {
    activeIndex = index;
    lightboxTrigger = item;
    updateLightbox();
    if (lightbox) lightbox.inert = false;
    lightbox?.classList.add("is-open");
    lightbox?.setAttribute("aria-hidden", "false");
    body.classList.add("menu-open");
    document.querySelector("[data-lightbox-close]")?.focus();
  }));

  document.querySelector("[data-lightbox-close]")?.addEventListener("click", closeLightbox);
  document.querySelector("[data-lightbox-prev]")?.addEventListener("click", () => {
    activeIndex = (activeIndex - 1 + galleryItems.length) % galleryItems.length;
    updateLightbox();
  });
  document.querySelector("[data-lightbox-next]")?.addEventListener("click", () => {
    activeIndex = (activeIndex + 1) % galleryItems.length;
    updateLightbox();
  });
  lightbox?.addEventListener("click", (event) => {
    if (event.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (event) => {
    if (!lightbox?.classList.contains("is-open")) return;
    if (event.key === "Escape") closeLightbox();
    else if (event.key === "ArrowLeft") {
      event.preventDefault();
      document.querySelector("[data-lightbox-prev]")?.click();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      document.querySelector("[data-lightbox-next]")?.click();
    } else keepFocusInside(lightbox, event);
  });
})();
