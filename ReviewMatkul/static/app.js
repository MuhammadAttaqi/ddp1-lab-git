(function () {
  "use strict";

  // 1. Theme Toggle
  const themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      const next = !document.documentElement.classList.contains("dark");
      document.documentElement.classList.toggle("dark", next);
      try {
        localStorage.setItem("theme", next ? "dark" : "light");
      } catch (e) {}
    });
  }

  // 2. Modal helpers (<dialog>)
  function openModal(id) {
    const dlg = document.getElementById(id);
    if (dlg && !dlg.open) dlg.showModal();
  }
  function closeModal(id) {
    const dlg = document.getElementById(id);
    if (dlg && dlg.open) dlg.close();
  }

  document.querySelectorAll("dialog").forEach(function (dlg) {
    dlg.addEventListener("click", function (e) {
      if (e.target === dlg) dlg.close();
    });
  });

  document.querySelectorAll("[data-close-modal]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      closeModal(btn.getAttribute("data-close-modal"));
    });
  });

  // 3. FilterBar on Home Page
  const filterBar = document.getElementById("filter-bar");
  if (filterBar) {
    const searchInput = document.getElementById("search");
    const semesterSel = document.getElementById("filter-semester");
    const sortSel = document.getElementById("filter-sort");
    let timer = null;

    function navigateWithPatch(patch) {
      const params = new URLSearchParams(window.location.search);
      Object.keys(patch).forEach(function (k) {
        const v = patch[k];
        if (!v || (k === "sort" && v === "rating")) {
          params.delete(k);
        } else {
          params.set(k, v);
        }
      });
      const qs = params.toString();
      window.location.href = qs ? "/?" + qs : "/";
    }

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        clearTimeout(timer);
        const val = searchInput.value.trim();
        timer = setTimeout(function () {
          navigateWithPatch({ q: val || null });
        }, 350);
      });
    }

    filterBar.querySelectorAll("[data-filter-prodi]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const val = btn.getAttribute("data-filter-prodi");
        const cur = new URLSearchParams(window.location.search).get("prodi") || "";
        navigateWithPatch({ prodi: !val || cur === val ? null : val });
      });
    });

    filterBar.querySelectorAll("[data-filter-type]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const val = btn.getAttribute("data-filter-type");
        const cur = new URLSearchParams(window.location.search).get("type") || "";
        navigateWithPatch({ type: !val || cur === val ? null : val });
      });
    });

    if (semesterSel) {
      semesterSel.addEventListener("change", function () {
        navigateWithPatch({ semester: semesterSel.value || null });
      });
    }

    if (sortSel) {
      sortSel.addEventListener("change", function () {
        navigateWithPatch({ sort: sortSel.value || "rating" });
      });
    }

    document.querySelectorAll("[data-clear-filters]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        window.location.href = "/";
      });
    });
  }

  // 4. Add Course Modal & Form
  const addCourseForm = document.getElementById("add-course-form");
  const acType = document.getElementById("ac-type");
  const acSemWrap = document.getElementById("ac-semester-wrap");
  const acNameInput = document.getElementById("ac-name");

  function syncAcSemesterVisibility() {
    if (!acType || !acSemWrap) return;
    if (acType.value === "WAJIB") {
      acSemWrap.classList.remove("hidden");
    } else {
      acSemWrap.classList.add("hidden");
    }
  }

  if (acType) {
    acType.addEventListener("change", syncAcSemesterVisibility);
    syncAcSemesterVisibility();
  }

  document.querySelectorAll("[data-open-add-course]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const prefill = btn.getAttribute("data-prefill-name") || "";
      if (acNameInput && prefill) acNameInput.value = prefill;
      openModal("add-course-modal");
    });
  });

  function showFieldErrors(prefix, fieldErrors) {
    document.querySelectorAll('[id^="' + prefix + '-"][id$="-error"]').forEach(function (el) {
      el.textContent = "";
      el.classList.add("hidden");
    });
    if (!fieldErrors) return;
    Object.keys(fieldErrors).forEach(function (field) {
      const msgs = fieldErrors[field];
      if (!msgs || !msgs.length) return;
      const el = document.getElementById(prefix + "-" + field + "-error");
      if (el) {
        el.textContent = msgs[0];
        el.classList.remove("hidden");
      }
    });
  }

  if (addCourseForm) {
    addCourseForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const formErr = document.getElementById("ac-form-error");
      const submitBtn = document.getElementById("ac-submit");
      const spinner = document.getElementById("ac-spinner");
      const submitLabel = document.getElementById("ac-submit-label");

      formErr.classList.add("hidden");
      formErr.innerHTML = "";
      showFieldErrors("ac", {});

      const typeVal = document.getElementById("ac-type").value;
      const semVal = document.getElementById("ac-semester").value;
      const payload = {
        code: document.getElementById("ac-code").value,
        name: document.getElementById("ac-name").value,
        sks: Number(document.getElementById("ac-sks").value),
        prodi: document.getElementById("ac-prodi").value,
        type: typeVal,
        semester: typeVal === "WAJIB" && semVal ? Number(semVal) : undefined,
        website: document.getElementById("ac-website").value,
      };

      submitBtn.disabled = true;
      spinner.classList.remove("hidden");
      submitLabel.textContent = "Menyimpan";

      try {
        const res = await fetch("/api/courses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          showFieldErrors("ac", data.fieldErrors || {});
          formErr.textContent = data.error || "Gagal menambahkan matkul.";
          if (typeof data.existingId === "number") {
            const link = document.createElement("a");
            link.href = "/courses/" + data.existingId;
            link.className = "ml-1 font-semibold underline";
            link.textContent = "Buka matkul tersebut";
            formErr.appendChild(link);
          }
          formErr.classList.remove("hidden");
          return;
        }
        closeModal("add-course-modal");
        window.location.href = "/courses/" + data.id;
      } catch (err) {
        formErr.textContent = "Koneksi bermasalah. Periksa internet kamu, lalu coba lagi.";
        formErr.classList.remove("hidden");
      } finally {
        submitBtn.disabled = false;
        spinner.classList.add("hidden");
        submitLabel.textContent = "Simpan matkul";
      }
    });
  }

  // 5. Course Detail: Review Sent Banner (?sent=1)
  const sentMsg = document.getElementById("review-sent-msg");
  if (sentMsg) {
    const params = new URLSearchParams(window.location.search);
    if (params.get("sent") === "1") {
      sentMsg.classList.remove("hidden");
      params.delete("sent");
      const cleanUrl = window.location.pathname + (params.toString() ? "?" + params.toString() : "");
      window.history.replaceState({}, "", cleanUrl);
      setTimeout(function () {
        sentMsg.classList.add("hidden");
      }, 6000);
    }
  }

  // 6. Helpful Button
  document.querySelectorAll("[data-helpful-btn]").forEach(function (btn) {
    const reviewId = btn.getAttribute("data-review-id");
    const key = "helpful:" + reviewId;
    const icon = btn.querySelector("[data-helpful-icon]");
    const countEl = btn.querySelector("[data-helpful-count]");
    let voted = false;
    try {
      voted = localStorage.getItem(key) === "1";
    } catch (e) {}

    function renderVoted() {
      btn.setAttribute("aria-pressed", voted ? "true" : "false");
      if (voted) {
        btn.classList.add("border-brand", "bg-brand/25", "font-semibold");
        btn.classList.remove("border-line", "hover:bg-sunken");
        if (icon) icon.classList.add("fill-brand", "stroke-[#C99700]");
      } else {
        btn.classList.remove("border-brand", "bg-brand/25", "font-semibold");
        btn.classList.add("border-line", "hover:bg-sunken");
        if (icon) icon.classList.remove("fill-brand", "stroke-[#C99700]");
      }
    }
    renderVoted();

    btn.addEventListener("click", async function () {
      if (btn.disabled) return;
      btn.disabled = true;
      try {
        const res = await fetch("/api/reviews/" + reviewId + "/helpful", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: voted ? "remove" : "add" }),
        });
        if (!res.ok) return;
        const data = await res.json();
        if (countEl) countEl.textContent = String(data.helpful);
        voted = !voted;
        renderVoted();
        try {
          if (voted) localStorage.setItem(key, "1");
          else localStorage.removeItem(key);
        } catch (e) {}
      } finally {
        btn.disabled = false;
      }
    });
  });

  // 7. Review Modal & Interactive Form
  const openReviewBtn = document.getElementById("open-review-btn");
  if (openReviewBtn) {
    openReviewBtn.addEventListener("click", function () {
      openModal("review-modal");
    });
  }

  const reviewForm = document.getElementById("review-form");
  if (reviewForm) {
    const starValues = { overall: 0, difficulty: 0, workload: 0, teaching: 0, grading: 0 };
    const selectedTags = [];
    const MAX_TAGS = 5;

    // Identity toggle
    const nameWrap = document.getElementById("rf-name-wrap");
    reviewForm.querySelectorAll('input[name="identity"]').forEach(function (radio) {
      radio.addEventListener("change", function () {
        const isAnon = radio.value === "anon" && radio.checked;
        if (isAnon) nameWrap.classList.add("hidden");
        else nameWrap.classList.remove("hidden");

        reviewForm.querySelectorAll("[data-identity-card]").forEach(function (card) {
          const cardAnon = card.getAttribute("data-identity-card") === "true";
          if (cardAnon === isAnon) {
            card.classList.add("border-ink", "bg-sunken");
            card.classList.remove("border-line");
          } else {
            card.classList.remove("border-ink", "bg-sunken");
            card.classList.add("border-line");
          }
        });
      });
    });

    // Interactive StarInputs
    reviewForm.querySelectorAll("[data-star-input]").forEach(function (fieldset) {
      const name = fieldset.getAttribute("data-name");
      const optional = fieldset.getAttribute("data-optional") === "true";
      const group = fieldset.querySelector("[data-star-group]");
      let hover = 0;

      function paint() {
        const shown = hover || starValues[name] || 0;
        fieldset.querySelectorAll("[data-star-svg]").forEach(function (svg) {
          const n = Number(svg.getAttribute("data-star-svg"));
          if (shown >= n) {
            svg.classList.add("fill-brand", "stroke-[#C99700]");
            svg.classList.remove("fill-transparent", "stroke-muted/50");
          } else {
            svg.classList.remove("fill-brand", "stroke-[#C99700]");
            svg.classList.add("fill-transparent", "stroke-muted/50");
          }
        });
      }

      group.addEventListener("mouseleave", function () {
        hover = 0;
        paint();
      });

      fieldset.querySelectorAll("[data-star-label]").forEach(function (lbl) {
        const n = Number(lbl.getAttribute("data-star-label"));
        const input = lbl.querySelector("input");
        lbl.addEventListener("mouseenter", function () {
          hover = n;
          paint();
        });
        input.addEventListener("click", function () {
          if (optional && starValues[name] === n) {
            starValues[name] = 0;
            input.checked = false;
          } else {
            starValues[name] = n;
          }
          paint();
        });
      });
    });

    // Tag pills
    const tagCountEl = document.getElementById("rf-tag-count");
    const tagButtons = reviewForm.querySelectorAll("[data-review-tag]");
    function syncTagsUI() {
      if (tagCountEl) tagCountEl.textContent = String(selectedTags.length);
      tagButtons.forEach(function (btn) {
        const tag = btn.getAttribute("data-review-tag");
        const active = selectedTags.indexOf(tag) !== -1;
        btn.setAttribute("aria-pressed", active ? "true" : "false");
        btn.disabled = !active && selectedTags.length >= MAX_TAGS;
        if (active) {
          btn.classList.add("border-brand", "bg-brand", "font-semibold", "text-brandink");
          btn.classList.remove("border-line", "hover:bg-sunken");
        } else {
          btn.classList.remove("border-brand", "bg-brand", "font-semibold", "text-brandink");
          btn.classList.add("border-line", "hover:bg-sunken");
        }
      });
    }
    tagButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const tag = btn.getAttribute("data-review-tag");
        const idx = selectedTags.indexOf(tag);
        if (idx !== -1) selectedTags.splice(idx, 1);
        else if (selectedTags.length < MAX_TAGS) selectedTags.push(tag);
        syncTagsUI();
      });
    });

    // Body character counter
    const bodyInput = document.getElementById("rf-body");
    const bodyCount = document.getElementById("rf-body-count");
    if (bodyInput && bodyCount) {
      bodyInput.addEventListener("input", function () {
        bodyCount.textContent = String(bodyInput.value.length);
      });
    }

    // Submit Review
    reviewForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const courseId = reviewForm.getAttribute("data-course-id");
      const formErr = document.getElementById("rf-form-error");
      const submitBtn = document.getElementById("rf-submit");
      const spinner = document.getElementById("rf-spinner");
      const submitLabel = document.getElementById("rf-submit-label");

      formErr.classList.add("hidden");
      showFieldErrors("rf", {});

      const isAnon = reviewForm.querySelector('input[name="identity"]:checked').value === "anon";
      const payload = {
        anonymous: isAnon,
        displayName: isAnon ? undefined : document.getElementById("rf-displayName").value,
        overall: starValues.overall,
        difficulty: starValues.difficulty,
        workload: starValues.workload,
        teaching: starValues.teaching || undefined,
        grading: starValues.grading || undefined,
        lecturer: document.getElementById("rf-lecturer").value || undefined,
        semesterTaken: document.getElementById("rf-semesterTaken").value,
        tags: selectedTags.slice(),
        body: bodyInput.value,
        website: document.getElementById("rf-website").value,
      };

      submitBtn.disabled = true;
      spinner.classList.remove("hidden");
      submitLabel.textContent = "Mengirim";

      try {
        const res = await fetch("/api/courses/" + courseId + "/reviews", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          showFieldErrors("rf", data.fieldErrors || {});
          formErr.textContent = data.error || "Gagal mengirim review.";
          formErr.classList.remove("hidden");
          return;
        }
        closeModal("review-modal");
        const nextUrl = new URL(window.location.href);
        nextUrl.searchParams.set("sent", "1");
        window.location.href = nextUrl.toString();
      } catch (err) {
        formErr.textContent = "Koneksi bermasalah. Periksa internet kamu, lalu coba lagi.";
        formErr.classList.remove("hidden");
      } finally {
        submitBtn.disabled = false;
        spinner.classList.add("hidden");
        submitLabel.textContent = "Kirim review";
      }
    });
  }
})();
