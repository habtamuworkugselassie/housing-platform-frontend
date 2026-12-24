<template>
  <!-- The company's logo, drawn: each of the mark's three bars is traced and filled in turn, then
       the name comes up under it. The bars are the logo's own shapes, measured from
       public/ethio-build-connect-mark.png; the name is the wordmark picture, placed where the
       logo has it (its top edge carries the tip of the third bar). On the dark panel the logo's
       dark bars are white, as in the wordmark. -->
  <svg
    class="brand-logo-draw"
    viewBox="364 165 352 647"
    role="img"
    aria-label="Ethio Build Connect"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path class="brand-logo-draw__bar brand-logo-draw__bar--1" d="M370 207 432 172 432 257 604 356 604 423 370 291Z" />
    <path class="brand-logo-draw__bar brand-logo-draw__bar--2" d="M370 322 604 456 604 525 370 391Z" />
    <path class="brand-logo-draw__bar brand-logo-draw__bar--3" d="M370 422 604 556 604 625 370 491Z" />
    <image
      class="brand-logo-draw__name"
      href="/images/branding/ethio-build-connect-wordmark.png"
      x="364"
      y="595"
      width="352"
      height="217"
    />
  </svg>
</template>

<style scoped>
.brand-logo-draw {
  display: block;
  aspect-ratio: 352 / 647;
}
/* Each bar is traced, then filled. The dash is the bar's own outline length (a little more), in
   the drawing's units: iPhone browsers do not all honour pathLength, and there the outline came
   out dotted and nothing was drawn. */
.brand-logo-draw__bar {
  fill: #fff;
  stroke: #fff;
  stroke-width: 3;
  stroke-linejoin: round;
  fill-opacity: 0;
  stroke-dasharray: 780;
  stroke-dashoffset: 780;
  animation-name: brand-trace, brand-fill;
  animation-duration: .9s, .45s;
  animation-timing-function: ease-in-out, ease-out;
  animation-fill-mode: forwards, forwards;
}
/* The middle bar is the logo's violet. */
.brand-logo-draw__bar--2 { fill: #8655ff; stroke: #8655ff; }
.brand-logo-draw__bar--1 { animation-delay: .1s, .8s; }
.brand-logo-draw__bar--2 { animation-delay: .45s, 1.15s; }
.brand-logo-draw__bar--3 { animation-delay: .8s, 1.5s; }
.brand-logo-draw__name {
  opacity: 0;
  animation: brand-name .6s ease-out 1.7s forwards;
}
@keyframes brand-trace { to { stroke-dashoffset: 0; } }
@keyframes brand-fill { to { fill-opacity: 1; } }
@keyframes brand-name { to { opacity: 1; } }

@media (prefers-reduced-motion: reduce) {
  .brand-logo-draw__bar { animation: none; fill-opacity: 1; stroke-dashoffset: 0; }
  .brand-logo-draw__name { animation: none; opacity: 1; }
}
</style>
