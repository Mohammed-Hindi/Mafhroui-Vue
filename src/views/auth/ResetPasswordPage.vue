<template>
  <!-- يصل برابط الدعوة لمرة واحدة ومرتبط بالبريد: GET /invite/{token} للتحقق ثم POST /invite/{token}/accept -->
  <NewPasswordCards
    title="تعيين كلمة مرور جديدة" subtitle="اختر كلمة مرور قوية لحسابك في المنصة"
    :done="submitted" :blocked="blocked" :loading="isLoading || checking"
    :error="pageError || authError || ''" :server-errors="serverErrors" :ask-email="!email" @submit="handleSubmit"
  />
</template>

<script>
import { mapState, mapActions } from 'pinia'
import { useAuthStore } from '@/stores/auth.store'
import NewPasswordCards from '@/components/auth/NewPasswordCards.vue'

const INVITE_ERRORS = {
  used: 'استُخدم هذا الرابط من قبل لتعيين كلمة المرور. سجّل الدخول بها، أو اطلب رابطًا جديدًا من «نسيت كلمة المرور».',
  expired: 'انتهت صلاحية هذا الرابط. اطلب رابطًا جديدًا من «نسيت كلمة المرور».',
  restricted: 'تم إيقاف هذا الحساب، يرجى التواصل مع العمادة.',
  invalid: 'هذا الرابط غير صحيح أو ناقص: انسخه كاملًا من الرسالة، أو اطلب رابطًا جديدًا من «نسيت كلمة المرور».'
}

export default {
  name: 'ResetPasswordPage',

  components: { NewPasswordCards },

  data() {
    return { submitted: false, blocked: false, checking: true, pageError: '', serverErrors: {} }
  },

  computed: {
    ...mapState(useAuthStore, { authError: 'error', isLoading: 'isLoading' }),

    token() {
      return String(this.$route.query.token || '')
    },

    email() {
      return String(this.$route.query.email || '')
    }
  },

  async mounted() {
    // فحص حالة الرابط قبل عرض الفورم — يمنع ظهور الفورم لرابط مستخدم/منتهٍ (حتى في التصفح الخفي)
    if (!this.token) {
      this.blocked = true
      this.pageError = INVITE_ERRORS.invalid
      this.checking = false
      return
    }

    try {
      const status = await this.checkInvite(this.token)
      if (status !== 'valid') {
        this.blocked = true
        this.pageError = INVITE_ERRORS[status] || INVITE_ERRORS.invalid
      }
    } catch (err) {
      this.blocked = true
      this.pageError = err.normalized?.status === 404 ? INVITE_ERRORS.invalid : [err.normalized?.message || err.message, err.normalized?.hint].filter(Boolean).join(' ')
    } finally {
      this.checking = false
    }
  },

  methods: {
    ...mapActions(useAuthStore, ['checkInvite', 'acceptInvite']),

    async handleSubmit(form) {
      try {
        await this.acceptInvite(this.token, { ...form, email: this.email || form.email })
        this.submitted = true
      } catch (err) {
        this.serverErrors = err.normalized?.errors || {}
      }
    }
  }
}
</script>
