<template>
  <div class="dash aps-page">
    <section class="gr gr-card sup-tall-card">
      <div class="sup-tall-slide">
        <SkeletonLoader v-if="discussionsLoading" :rows="4" height="70px" />
        <SlideTable v-else :rows="rows" :size="5" label="المناقشات">
          <template #default="{ rows: shown }">
            <div class="gr-table-wrap">
              <table class="gr-table aps-table">
                <thead>
                  <tr>
                    <th class="hm-center">الشعبة</th>
                    <th class="hm-center">دورك</th>
                    <th>المجموعة</th>
                    <th>المشروع</th>
                    <th>الطلاب وأماكن تواجدهم</th>
                    <th class="hm-center">الموعد</th>
                    <th class="hm-center">القاعة</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="r in shown" :key="r.id" class="gr-row">
                    <td class="hm-center">
                      <button v-if="r.mine" type="button" class="ev-sec-chip aps-sec" :title="`تفاصيل ${r.team}`" @click="openTeam(r.teamId)">شعبة {{ r.section }}</button>
                      <span v-else class="ev-sec-chip">شعبة {{ r.section }}</span>
                    </td>
                    <td class="hm-center"><span :class="['aps-role', r.mine && 'is-mine']">{{ r.mine ? 'مشرف' : 'مناقش' }}</span></td>
                    <td><b>{{ r.team }}</b></td>
                    <td class="ad-proj-cell">
                      <b>{{ r.project }}</b>
                      <span v-if="r.spec" class="ad-proj-spec">{{ r.spec }}</span>
                    </td>
                    <td>
                      <span v-if="!r.mine">المشرف: {{ r.supervisor }}</span>
                      <ul v-else class="dp-students">
                        <li v-for="m in r.members" :key="m.id">{{ m.name }} <span class="pt-muted">— {{ REGIONS[m.region] || 'غير محدد' }}</span></li>
                        <li v-if="!r.members.length" class="pt-muted">—</li>
                      </ul>
                    </td>
                    <td class="hm-center">
                      <span class="mono aps-date">{{ r.date }}</span>
                      <span class="svm-when">{{ r.time }}</span>
                    </td>
                    <td class="hm-center"><bdi>{{ r.room }}</bdi></td>
                  </tr>
                  <tr v-if="!rows.length"><td colspan="7" class="gr-empty">لم تُنشر مناقشات لمجموعاتك أو مناقشات تشارك فيها بعد</td></tr>
                </tbody>
              </table>
            </div>
          </template>
          <template #after>
            <div class="gr-sumbar dp-sumbar">
              <span>مناقشات مجموعاتك: {{ rows.filter((r) => r.mine).length }}</span>
              <span>تناقش فيها: {{ rows.filter((r) => !r.mine).length }}</span>
              <span>القاعات: {{ [...new Set(rows.map((r) => r.room))].join('، ') || '—' }}</span>
              <span>الأيام: {{ new Set(rows.map((r) => r.date)).size }}</span>
            </div>
          </template>
        </SlideTable>
      </div>
    </section>

    <TeamDetailsModal v-model="teamOpen" :team-id="teamId" :spec="specOf(teamId)" />
  </div>
</template>

<script>
import { reportFailure } from '@/utils/reportFailure'
import { mapState, mapActions } from 'pinia'
import SlideTable from '@/components/ui/SlideTable.vue'
import TeamDetailsModal from '@/components/shared/TeamDetailsModal.vue'
import { useDiscussionsStore } from '@/stores/discussions.store'
import { useAuthStore } from '@/stores/auth.store'
import { loadGroups } from '@/services/adminData'
import { REGIONS } from '@/utils/progressData'

export default {
  name: 'SupervisorAppointmentsPage',

  components: { SlideTable, TeamDetailsModal },

  data() {
    return { REGIONS, groups: [], teamOpen: false, teamId: null }
  },

  computed: {
    ...mapState(useDiscussionsStore, ['discussions', 'discussionsLoading']),
    ...mapState(useAuthStore, ['user']),

    rows() {
      const me = this.user?.id
      const supervises = (d) => d.supervisor_id === me || d.project?.team?.supervisor_id === me
      const examines = (d) => String(d.committee || '').split(' | ')[0].split(/[،,]/).some((name) => name.trim() === this.user?.name)
      return this.discussions
        .filter((d) => d.status === 'confirmed' && (supervises(d) || examines(d)))
        .map((d) => {
          const teamId = d.project?.team?.id ?? d.project?.team_id ?? null
          const g = this.groups.find((x) => x.id === teamId)
          return {
            id: d.id,
            mine: supervises(d),
            supervisor: d.supervisor?.name || '—',
            teamId,
            section: d.project?.team?.section || g?.section || '—',
            team: d.project?.team?.name || g?.teamName || '—',
            project: d.project?.name || '—',
            spec: g?.spec || '',
            members: g?.members || [],
            date: (d.discussion_date || '').slice(0, 10),
            time: (d.discussion_time || '').slice(0, 5),
            room: d.place
          }
        })
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
    }
  },

  created() {
    this.fetchDiscussions().catch((err) => this.$toast?.error(`تعذّر تحميل مواعيد المناقشات: ${err.normalized?.message}`))
    loadGroups().then((gs) => { this.groups = gs }).catch(reportFailure('تعذّر تحميل مجموعاتك'))
  },

  methods: {
    ...mapActions(useDiscussionsStore, ['fetchDiscussions']),

    specOf(teamId) {
      return this.groups.find((g) => g.id === teamId)?.spec || ''
    },

    openTeam(teamId) {
      if (!teamId) return
      this.teamId = teamId
      this.teamOpen = true
    }
  }
}
</script>

<style scoped>
.aps-table .aps-date, .aps-table .ev-sec-chip { white-space: nowrap; }
.aps-role { display: inline-block; padding: 3px 10px; border-radius: 4px; font-size: 12.5px; font-weight: 700; color: var(--color-success); background: color-mix(in srgb, var(--color-success) 10%, var(--color-surface)); }
.aps-role.is-mine { color: var(--ucas-blue); background: color-mix(in srgb, var(--ucas-blue) 9%, var(--color-surface)); }
</style>
