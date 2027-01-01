<template>
  <svg :width="Math.round(size * 0.4)" :height="size" viewBox="44 18 226 568" fill="none" role="img" aria-label="شعار الكلية الجامعية للعلوم التطبيقية">
    <path d="M124 243C88 300 66 380 70 450C74 512 100 556 124 578C128 546 135 516 142 494C118 450 106 400 108 340C109 300 115 268 124 243Z" fill="#6CBB4A" />
    <path d="M52 98L130 25C178 95 212 200 212 330C212 440 175 525 124 578C150 500 158 420 152 340C146 240 112 160 52 98Z" fill="#1660AB" />
    <circle cx="203" cy="70" r="29" fill="#9B9B9B" />
    <circle cx="228" cy="127" r="27" fill="#9B9B9B" />
  </svg>
</template>

<script>
export default {
  name: 'UcasLogo',
  props: {
    size: { type: Number, default: 48 }
  }
}
</script>
