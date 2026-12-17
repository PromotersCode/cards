// מפה מופשטת של הארץ (ים, ירדן, כנרת, ים המלח), משותפת למשחקים שעל המפה.
// מערכת צירים: x מערב (0) → מזרח (100), y צפון (0) → דרום (160).
export const MAP = `<svg class="map" viewBox="0 0 100 160" preserveAspectRatio="none" aria-hidden="true">
  <defs><pattern id="waves" width="6" height="4" patternUnits="userSpaceOnUse"><path d="M0 2 q1.5 -1.5 3 0 t3 0" fill="none" stroke="#9cc3d6" stroke-width=".4"/></pattern></defs>
  <rect width="100" height="160" fill="#efe3c8"/>
  <path d="M68 0 H100 V160 H70 Z" fill="#e6d2aa"/>
  <path d="M0 118 H72 V160 H0 Z" fill="#ead9b0" opacity=".9"/>
  <path d="M0 0 H16 C14 25 15 40 12 60 C10 85 8 105 4 130 L0 160 Z" fill="#cfe4ee"/>
  <path d="M0 0 H16 C14 25 15 40 12 60 C10 85 8 105 4 130 L0 160 Z" fill="url(#waves)"/>
  <path d="M63 0 C63 10 62 18 63 24" stroke="#7fb0c8" stroke-width="1.2" fill="none"/>
  <ellipse cx="63" cy="30" rx="3.2" ry="6" fill="#a9d0e2"/>
  <path d="M63 36 C66 55 64 75 67 98" stroke="#7fb0c8" stroke-width="1.2" fill="none"/>
  <ellipse cx="67" cy="112" rx="3.4" ry="13" fill="#a9d0e2"/>
  <text x="5" y="80" font-size="3.6" fill="#5b8aa0" transform="rotate(-90 5 80)" text-anchor="middle">הים הגדול</text>
  <text x="71" y="70" font-size="3" fill="#5b8aa0" transform="rotate(-82 71 70)" text-anchor="middle">הירדן</text>
</svg>`;
