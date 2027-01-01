<template>
  <section class="us-hero">
    <div class="us-hero-bg" aria-hidden="true" :style="{ backgroundImage: `url(${heroCover})` }"></div>
    <div class="us-wrap us-hero-in">
      <h1>منصة {{ APP_NAME }} لمشاريع التخرج</h1>
      <p>
        منصة موحّدة تربط الطلاب بالمشرفين ولجنة الإشراف لإدارة المقترحات والمهام والاجتماعات
        والمناقشات وأرشفة مشاريع التخرج المميّزة في الكلية الجامعية للعلوم التطبيقية.
      </p>
      <router-link :to="isAuthenticated ? homeRoute : { name: 'login' }" class="us-btn is-white is-solid">
        {{ isAuthenticated ? 'لوحة التحكم' : 'تسجيل الدخول' }}
      </router-link>
    </div>
  </section>
</template>

<script setup>
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth.store'
import { APP_NAME } from '@/utils/constants'
import heroCover from '@/assets/hero/ucas-cover.jpg'

const { isAuthenticated, homeRoute } = storeToRefs(useAuthStore())
</script>
