/* Show errors in the site's language, including forms added by the dashboard. */
window.MeowForms = (() => {
  function errorFor(field) {
    const value = field.type === "password" ? field.value : field.value.trim();
    if (field.validity.badInput) return "Please enter a number.";
    if (field.validity.valueMissing || (field.required && !value)) {
      if (field.type === "checkbox") return "Please tick this box to continue.";
      if (field.type === "radio" || field.tagName === "SELECT")
        return "Please select an option.";
      return "Please fill in this field.";
    }
    if (!value) return "";
    if (field.type === "email" &&
        (field.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)))
      return "Please enter a valid email address.";
    if (field.type === "number" && !field.validity.valid)
      return "Enter a whole number from 1 to 360.";
    if (field.minLength > value.length)
      return `Please enter at least ${field.minLength} characters.`;
    if (field.maxLength >= 0 && value.length > field.maxLength)
      return `Please enter at most ${field.maxLength} characters.`;
    return "";
  }

  function clear(form) {
    if (!form) return;
    form.querySelector(".field-feedback")?.remove();
    for (const field of form.querySelectorAll('[aria-invalid="true"]')) {
      field.removeAttribute("aria-invalid");
      field.removeAttribute("aria-describedby");
    }
  }

  function validate(section) {
    const form = section.closest("form");
    clear(form);
    for (const field of section.querySelectorAll("input, select, textarea")) {
      if (!field.willValidate || field.closest("[hidden]")) continue;
      const message = errorFor(field);
      if (!message) continue;
      const feedback = document.createElement("p");
      feedback.id = form.id + "-feedback";
      feedback.className = "form-error field-feedback";
      feedback.setAttribute("role", "alert");
      feedback.textContent = message;
      const group = field.closest(".field, .check-label, fieldset") || field;
      if (group.matches(".field")) group.append(feedback);
      else group.after(feedback);
      field.setAttribute("aria-invalid", "true");
      field.setAttribute("aria-describedby", feedback.id);
      field.focus();
      feedback.scrollIntoView({ block: "nearest" });
      return false;
    }
    return true;
  }

  // Rehoming validates each visible step on Next and on Enter.
  document.addEventListener("submit", (event) => {
    // Never fall back to a browser GET with credentials if the API is offline.
    event.preventDefault();
    const form = event.target;
    if (form.id === "rehome-form") return;
    if (!validate(form)) {
      event.stopImmediatePropagation();
    }
  }, true);
  document.addEventListener("input", (event) => {
    const field = event.target;
    if (field.matches('[aria-invalid="true"], input[type=radio]')) clear(field.form);
  });
  document.addEventListener("reset", (event) => clear(event.target));

  return { validate, clear };
})();
