/* Display care articles and save checklist progress. */
document.addEventListener("DOMContentLoaded", async () => {
  const U = MeowUI;
  const articles = {
    prepare: {
      title: "Adoption preparation",
      image: "hero",
      intro: "Equipment, home safety and household responsibilities.",
      body: [
        [
          "A shared commitment",
          "Talk with everyone in your household about responsibilities, routine, and the ongoing time and costs involved. Check that your living arrangements allow cats.",
        ],
        [
          "Prepare the space",
          "Choose a quiet room and arrange the basics before arrival: a carrier, litter tray, bowls, a comfortable resting place and appropriate enrichment. Check windows, doors and places where a cat could become trapped.",
        ],
        [
          "Get to know the individual",
          "Ask the rehomer about the cat’s history, routine, temperament and care requirements. Discuss introductions and any existing pets. A preference quiz is only a starting point.",
        ],
      ],
    },
    settle: {
      title: "Settling in",
      image: "pepper",
      intro: "Introductions, routine and a quiet room.",
      body: [
        [
          "Keep the beginning quiet",
          "Provide a calm space and keep the household routine predictable. Avoid bringing everyone in to meet the cat at once.",
        ],
        [
          "Let the cat approach",
          "Allow hiding and resting without forcing interaction. Ask the rehomer about familiar bedding, food and routines that may help with the transition.",
        ],
        [
          "Stay in touch",
          "Keep contact details for the rehomer and your veterinary professional. If you have concerns about health or behaviour, seek appropriate professional advice.",
        ],
      ],
    },
    routine: {
      title: "Daily care",
      image: "cleo",
      intro: "Feeding, litter care, grooming and play.",
      body: [
        [
          "Care is a daily habit",
          "Plan for feeding, fresh water, litter care, play, grooming where needed, and a clean resting space. Discuss the right routine for the individual cat with the rehomer and vet.",
        ],
        [
          "Make room for enrichment",
          "Offer appropriate play and places to scratch, rest and observe. Learn what your cat enjoys and respect their need for quiet time.",
        ],
        [
          "Keep a simple record",
          "Record useful observations and appointments. Your adoption diary can capture everyday milestones; medical questions belong with a veterinary professional.",
        ],
      ],
    },
    commitment: {
      title: "Long-term care",
      image: "milo",
      intro: "Budget, travel arrangements and veterinary care.",
      body: [
        [
          "Plan for change",
          "Consider who will care for your cat during travel, a move, or changes to your schedule. Discuss a realistic long-term plan with your household.",
        ],
        [
          "Budget thoughtfully",
          "Plan for routine supplies and veterinary care, including unexpected costs. A cat’s needs continue beyond the excitement of adoption day.",
        ],
        [
          "Keep learning",
          "Use reliable care resources and build a relationship with your veterinary professional. Review your plans as your companion’s needs change.",
        ],
      ],
    },
  };
  document.getElementById("guide-roadmap").innerHTML = Object.entries(articles)
    .map(
      ([key, article], index) =>
        `<li class="guide-stage">
          <svg class="guide-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d="M 25 0 C 25 48 75 52 75 100" vector-effect="non-scaling-stroke" />
          </svg>
          <span class="guide-node" aria-hidden="true">${index + 1}</span>
          <article class="guide-card">
            <img src="assets/images/${article.image}.jpg" alt="A cat at home" loading="${index === 0 ? "eager" : "lazy"}">
            <div>
              <h2>${article.title}</h2>
              <p>${article.intro}</p>
              <button class="guide-bubble cat-head-bubble" type="button" data-article="${key}">Read the guide</button>
            </div>
          </article>
        </li>`,
    )
    .join("");
  document.addEventListener("click", (e) => {
    const button = e.target.closest("[data-article]");
    if (!button) return;
    const a = articles[button.dataset.article];
    if (!a) return;
    document.getElementById("article-title").textContent = a.title;
    document.getElementById("article-content").innerHTML =
      `<p>${a.intro}</p>` +
      a.body
        .map(([title, text]) => `<h3>${title}</h3><p>${text}</p>`)
        .join("");
    document.getElementById("article-dialog").showModal();
  });
  if (!(await MeowStore.ready)) return;
  function checklist() {
    const checked = MeowStore.checklist();
    document.getElementById("checklist-items").innerHTML = MeowData.checklist
      .map(
        (text, i) =>
          `<label class="checklist-item"><input type="checkbox" data-check="${i}" ${checked.includes(i) ? "checked" : ""}><span>${text}</span></label>`,
      )
      .join("");
    document.getElementById("checklist-count").textContent =
      `${checked.length} of ${MeowData.checklist.length} ready`;
    document.getElementById("checklist-progress").value = checked.length;
  }
  document
    .getElementById("checklist-items")
    .addEventListener("change", async (e) => {
      if (e.target.matches("[data-check]")) {
        if (!U.requireUser()) return;
        e.target.disabled = true;
        if (
          !(await MeowStore.setChecklist(
            Number(e.target.dataset.check),
            e.target.checked,
          ))
        )
          U.toast(MeowStore.error());
        checklist();
      }
    });
  checklist();
});
