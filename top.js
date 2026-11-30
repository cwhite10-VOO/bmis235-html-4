// Adds a "Back to top" button that shows up once you scroll down the page.
(function () {
  var btn = document.createElement("button");
  btn.className = "to-top";
  btn.type = "button";
  btn.innerHTML = "&#8593; Top";
  btn.title = "Back to the top of the page";
  btn.setAttribute("aria-label", "Back to the top of the page");
  btn.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  document.body.appendChild(btn);
  function update() { btn.classList.toggle("show", window.scrollY > 400); }
  window.addEventListener("scroll", update, { passive: true });
  update();
})();
