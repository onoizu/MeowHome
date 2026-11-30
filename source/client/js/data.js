/* Breed options, preparation checklist and matching questions. */
window.MeowData = {
  // Discovery and rehoming share breed and coat options.
  breedGroups: [
    {
      label: "Domestic and mixed cats",
      breeds: ["Domestic Shorthair", "Domestic Longhair", "Mixed / Unknown"],
    },
    {
      label: "Short-haired breeds",
      breeds: [
        "British Shorthair",
        "British Shorthair (Golden Shaded)",
        "British Shorthair (Silver Shaded)",
        "American Shorthair",
        "Siamese",
        "Bengal",
        "Russian Blue",
        "Exotic Shorthair",
      ],
    },
    {
      label: "Long-haired breeds",
      breeds: [
        "Ragdoll",
        "Persian",
        "Maine Coon",
        "Norwegian Forest Cat",
        "Siberian",
      ],
    },
    { label: "Hairless breeds", breeds: ["Sphynx"] },
  ],
  checklist: [
    "Agree on care responsibilities at home",
    "Check that your home permits cats",
    "Prepare secure windows and doors",
    "Set up a quiet settling-in room",
    "Prepare a carrier, litter tray and bowls",
    "Plan food, play and ongoing care",
    "Arrange a first veterinary appointment",
  ],
  questions: [
    {
      key: "energy",
      title: "Preferred energy level?",
      options: [
        ["calm", "Calm"],
        ["active", "Active"],
        ["any", "No preference"],
      ],
    },
    {
      key: "experience",
      title: "Cat-care experience?",
      options: [
        ["new", "First-time adopter"],
        ["experienced", "Experienced adopter"],
      ],
    },
    {
      key: "care",
      title: "Grooming preference?",
      options: [
        ["easy", "Simple routine"],
        ["regular", "Regular grooming"],
      ],
    },
    {
      key: "pets",
      title: "Other pets at home?",
      options: [
        ["yes", "Yes"],
        ["no", "No"],
      ],
    },
    {
      key: "age",
      title: "Preferred age?",
      options: [
        ["kitten", "Kitten · under 1 year"],
        ["adult", "Adult · 1–6 years"],
        ["senior", "Senior · 7+ years"],
        ["any", "Any age"],
      ],
    },
  ],
};
