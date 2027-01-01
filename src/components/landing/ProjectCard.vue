<template>
  <router-link :to="{ name: 'project-showcase', params: { id: project.id }, query: project.video_url ? { play: 1 } : {} }" class="us-pick">
    <span class="us-pick-media">
      <img v-if="project.cover" :src="project.cover" alt="" loading="lazy">
      <UcasLogo v-else :size="64" />
    </span>
    <span class="us-pick-body">
      <small>{{ [project.program_name, project.degree, !compact && project.semester].filter(Boolean).join(' · ') }}</small>
      <strong>{{ project.title }}</strong>
      <span v-if="!compact && project.description" class="us-pick-desc">{{ project.description }}</span>
      <span v-if="!compact && project.members">الفريق: {{ project.members }}</span>
      <span>إشراف: {{ project.supervisor_name }}</span>
      <span v-if="project.video_url" class="us-pick-video"><Play :size="14" /> مشاهدة الفيديو</span>
    </span>
  </router-link>
</template>

<script setup>
import { Play } from 'lucide-vue-next'
import UcasLogo from '@/components/icons/UcasLogo.vue'

defineProps({
  project: { type: Object, required: true },
  compact: { type: Boolean, default: false }
})
</script>
