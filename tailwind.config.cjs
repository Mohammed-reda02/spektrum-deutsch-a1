module.exports = {
  content: ["./index.html", "./assets/**/*.js", "./data/**/*.{json,js,html}"],
  darkMode: "class",
  theme: { extend: {
    fontFamily: {
      ar: ["Cairo", "Segoe UI", "Tahoma", "sans-serif"],
      de: ["Inter", "Segoe UI", "Arial", "sans-serif"]
    },
    colors: {
      brand: {50:"#DAF1DE",100:"#F4F9F5",600:"#235347",700:"#163832",800:"#163832",900:"#0B2826"},
      tealAccent: {50:"#EAF4EC",600:"#235347",700:"#163832"}
    }
  }}
};