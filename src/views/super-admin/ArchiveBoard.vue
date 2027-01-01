<template>
  <div class="dash">
    <section v-if="current" class="dash-card ad-card">
        <nav class="ab-sbar" aria-label="تنقّل المشاريع">
          <button type="button" class="pbtn is-cyan" @click="current = null"><ArrowRight :size="16" /> كل المشاريع</button>
          <span v-if="curIndex >= 0" class="ab-sbar-pos">{{ curIndex + 1 }} / {{ visible.length }}</span>
          <span class="ab-sbar-nav">
            <button type="button" class="pbtn is-outline is-sm" :disabled="curIndex <= 0" @click="step(-1)"><ChevronRight :size="15" /> السابق</button>
            <button type="button" class="pbtn is-outline is-sm" :disabled="curIndex < 0 || curIndex >= visible.length - 1" @click="step(1)">التالي <ChevronLeft :size="15" /></button>
            <button type="button" class="pbtn is-outline is-sm" title="فتح في نافذة جديدة" aria-label="فتح في نافذة جديدة" @click="openInNewTab({ project: current.id })"><ExternalLink :size="15" /></button>
          </span>
        </nav>

        <div class="ab-show">
          <figure :class="['ab-stage', report?.video_url && 'has-video']">
            <img v-if="report?.cover_url" :src="report.cover_url" :alt="current.project">
            <span v-else class="ab-stage-ph" aria-hidden="true"><UcasLogo :size="74" /></span>
            <span class="ab-stage-sec">شعبة {{ current.section }}</span>
            <span v-if="current.featured" class="ab-card-star"><Crown :size="14" /> مرموق</span>
            <button v-if="report?.video_url" type="button" class="ab-play" aria-label="تشغيل فيديو البرومو" @click="viewing = promo"><PlayCircle :size="58" /></button>
            <figcaption>{{ report?.video_url ? 'فيديو العرض، اضغط للتشغيل' : report?.cover_url ? 'غلاف المشروع' : 'لم يُرفع غلاف بعد' }}</figcaption>
          </figure>

          <aside class="ab-info">
            <small class="ab-info-spec">{{ current.spec }} · {{ DEGREES[current.degree] }}</small>
            <h3>{{ current.project }}</h3>
            <ProjectRating :stars="current.stars" :featured="current.featured" :featured-by="current.featuredBy" :featured-at="current.featuredAt" :size="16" />
            <dl class="ab-info-data">
              <div><dt><UserRound :size="14" /> المشرف</dt><dd>{{ current.supName }}</dd></div>
              <div><dt><CalendarDays :size="14" /> تسليم التقرير</dt><dd>{{ report ? formatDate(report.created_at) : '—' }}</dd></div>
              <div><dt><Archive :size="14" /> تاريخ الأرشفة</dt><dd>{{ formatDate(current.archivedAt) }}</dd></div>
            </dl>
            <h5 class="ab-info-h"><Users :size="15" /> فريق المشروع <small>{{ current.members.length }}</small></h5>
            <ul class="ab-team">
              <li v-for="m in current.members" :key="m.id || m.name">{{ m.name }}</li>
              <li v-if="!current.members.length" class="pt-muted">لا يوجد طلاب</li>
            </ul>
            <button v-if="canFeature" type="button" :class="['pbtn ar-feature', current.featured ? 'is-green' : 'is-outline']" :aria-pressed="current.featured" @click="toggleFeatured(current)">
              <Crown :size="15" /> {{ current.featured ? 'مرموق، معروض في المعرض' : 'تصنيف المشروع كمرموق (يظهر في المعرض)' }}
            </button>
            <button v-if="!isSup" type="button" class="pbtn is-outline" :disabled="archiving" @click="unarchive">
              <ArchiveRestore :size="15" /> إعادة إلى بانتظار الأرشفة
            </button>
          </aside>
        </div>

        <h4 class="ad-sub">ملفات المشروع</h4>
        <ReportFiles :report="report" />

        <div class="ab-record">
          <SkeletonLoader v-if="!record && !recordError" :rows="2" height="44px" />
          <ErrorDetails v-else-if="recordError" :info="recordError" />
          <template v-else>
            <p v-if="record.archive_reason" class="ab-reason"><b>أرشفه {{ record.archived_by }} قبل اكتمال الموافقات</b>{{ record.archive_reason }}</p>
            <ArchiveApprovals :item="record" />
          </template>
        </div>
    </section>

    <section v-else :class="['gr', 'gr-card', 'evp-card', isSup && 'sup-tall-card']">
      <div class="gr-filters" aria-label="تصفية المشاريع">
        <label class="gr-search"><Search :size="16" /><input v-model.trim="q" type="search" placeholder="بحث بالمشروع أو الشعبة أو المشرف أو الطالب…"></label>
        <div class="ab-viewtog" role="group" aria-label="طريقة العرض">
          <button type="button" :class="['ab-viewtog-btn', layout === 'gallery' && 'is-active']" :aria-pressed="layout === 'gallery'" title="معرض الأعمال" @click="layout = 'gallery'"><LayoutGrid :size="17" /></button>
          <button type="button" :class="['ab-viewtog-btn', layout === 'table' && 'is-active']" :aria-pressed="layout === 'table'" title="جدول" @click="layout = 'table'"><List :size="17" /></button>
        </div>
        <label class="gr-pick">
          <select v-model="view" class="gr-select" aria-label="العرض">
            <option v-for="v in views" :key="v.key" :value="v.key">{{ v.label }} ({{ v.count }})</option>
          </select>
        </label>
        <label class="gr-pick">
          <select v-model="f.spec" class="gr-select" aria-label="التخصص">
            <option value="">كل التخصصات</option>
            <option v-for="sp in specs" :key="sp" :value="sp">{{ sp }} ({{ inView.filter((x) => x.spec === sp).length }})</option>
          </select>
        </label>
        <label v-if="!isSup" class="gr-pick">
          <select v-model="f.degree" class="gr-select" aria-label="الدرجة">
            <option value="">دبلوم وبكالوريوس</option>
            <option v-for="(l, k) in DEGREES" :key="k" :value="k">{{ l }}</option>
          </select>
        </label>
        <label v-else class="gr-pick">
          <select v-model="f.gender" class="gr-select" aria-label="الفئة">
            <option value="">طلاب وطالبات</option>
            <option value="male">طلاب</option>
            <option value="female">طالبات</option>
          </select>
        </label>
        <label class="gr-pick gr-pick-rows">
          <select v-model.number="pageSize" class="gr-select" aria-label="عدد الصفوف">
            <option :value="25">25</option>
            <option :value="50">50</option>
            <option :value="100">100</option>
          </select>
        </label>
        <router-link :to="{ name: isSup ? 'supervisor-archive-queue' : 'committee-archive-queue' }" class="pbtn is-outline is-sm ab-queue"><FolderClock :size="15" /> مشاريع بانتظار الأرشفة</router-link>
      </div>

        <SkeletonLoader v-if="loading" :rows="5" height="44px" />
      <template v-else-if="layout === 'gallery'">
        <div class="sup-tall-slide">
          <template v-if="!f.spec && !q">
            <p v-if="!folders.length" class="gr-empty">{{ projects.length ? 'لا توجد مشاريع مطابقة' : 'الأرشيف فارغ. يدخله المشروع بعد موافقة أعضاء لجنة المناقشة.' }}</p>
            <SlideTable v-else :rows="folders" :size="pageSize" label="التخصصات" v-slot="{ rows: shownFolders }">
            <div class="ab-folders">
              <div v-for="fd in shownFolders" :key="fd.spec" class="ab-folder" role="button" tabindex="0" @click="f.spec = fd.spec" @keydown.enter="f.spec = fd.spec">
                <span class="ab-fan" aria-hidden="true">
                  <span v-for="(it, i) in fd.items" :key="it.id" class="ab-fan-card" :style="{ '--i': i, '--n': fd.items.length }">
                    <img v-if="it.cover" :src="it.cover" alt="" loading="lazy">
                    <span v-else class="ab-fan-ph"><UcasLogo :size="26" /><b>{{ it.title }}</b></span>
                  </span>
                </span>
                <span class="ab-folder-ic"><Folder :size="30" /><b>{{ fd.count }}</b></span>
                <span class="ab-folder-body">
                  <strong>{{ fd.spec }}</strong>
                  <small>{{ fd.degrees }}</small>
                  <span class="ab-folder-stats">
                    <span v-if="fd.featured"><Crown :size="13" /> {{ fd.featured }} مرموق</span>
                  </span>
                </span>
                <span class="ab-break" aria-hidden="true" />
                <button type="button" class="ab-newtab" title="فتح في نافذة جديدة" @click.stop="openInNewTab({ spec: fd.spec })"><ExternalLink :size="15" /> فتح في نافذة جديدة</button>
              </div>
            </div>
            </SlideTable>
          </template>

          <template v-else>
            <nav class="ab-crumbs" aria-label="مسار التصفح">
              <button type="button" @click="f.spec = ''; q = ''"><FolderOpen :size="15" /> كل التخصصات</button>
              <span>/</span>
              <b>{{ f.spec || `نتائج البحث «${q}»` }}</b>
              <span class="dash-chip">{{ visible.length }} مشروع</span>
            </nav>
            <p v-if="!visible.length" class="gr-empty">لا توجد مشاريع مطابقة</p>
            <SlideTable v-else :rows="visible" :size="pageSize" label="المشاريع">
              <template #default="{ rows: pageRows }">
                <div class="ab-gallery">
                  <article v-for="p in pageRows" :key="p.id" class="ab-card ab-pf" tabindex="0" @click="openProject(p)" @keydown.enter="openProject(p)">
                    <div class="ab-card-media">
                      <img v-if="p.report?.cover_url" :src="p.report.cover_url" alt="" class="ab-card-cover" loading="lazy">
                      <span v-else class="ab-card-mark" aria-hidden="true"><UcasLogo :size="40" /></span>
                      <span class="ab-card-sec">شعبة {{ p.section }}</span>
                      <span v-if="p.featured" class="ab-card-star ab-pf-star" title="مشروع مرموق يظهر في المعرض"><Crown :size="14" /> مرموق</span>
                      <span v-if="p.report?.video_url" class="ab-pf-play" aria-hidden="true"><PlayCircle :size="20" /></span>
                      <span class="ab-pf-hover"><span>عرض المشروع <ChevronLeft :size="15" /></span></span>
                    </div>
                    <div class="ab-card-body">
                      <small>{{ p.spec }} · {{ DEGREES[p.degree] }}</small>
                      <h4>{{ p.project }}</h4>
                      <span class="ab-pf-sup"><UserRound :size="14" /> {{ p.supName }}</span>
                      <ul class="ab-pf-names" aria-label="فريق المشروع">
                        <li v-for="m in p.members" :key="m.id || m.name">{{ m.name }}</li>
                        <li v-if="!p.members.length" class="is-empty">لا يوجد طلاب</li>
                      </ul>
                      <ProjectRating :stars="p.stars" :featured="p.featured" :featured-by="p.featuredBy" :featured-at="p.featuredAt" :size="13" />
                    </div>
                    <footer class="ab-card-foot" @click.stop>
                      <span class="ab-date">أُرشف {{ formatDate(p.archivedAt) }}</span>
                      <span class="ab-pf-icons">
                        <button v-if="canFeature" type="button" :class="['ab-pf-ic', p.featured && 'is-on']" :aria-pressed="p.featured" :title="featuredTitle(p)" @click="toggleFeatured(p)">
                          <Crown :size="15" />
                        </button>
                        <button type="button" class="ab-pf-ic" title="فتح في نافذة جديدة" aria-label="فتح في نافذة جديدة" @click="openInNewTab({ project: p.id })"><ExternalLink :size="15" /></button>
                      </span>
                    </footer>
                  </article>
                </div>
              </template>
            </SlideTable>
          </template>
        </div>
        <div class="gr-sumbar">
          <span>عدد المشاريع: {{ visible.length }}</span>
          <span>المرموقة: {{ visible.filter((p) => p.featured).length }}</span>
        </div>
      </template>

      <div v-else class="sup-tall-slide">
        <SlideTable :rows="visible" :size="pageSize" label="المشاريع">
          <template #default="{ rows: pageRows }">
            <div class="gr-table-wrap">
              <table class="gr-table evp-table ad-table">
                <thead>
                  <tr>
                    <th class="hm-center">الشعبة</th>
                    <th data-rt-show>المشروع والطلبة</th>
                    <th class="hm-center">المشرف</th>
                    <th class="hm-center">تسليم التقرير</th>
                    <th class="hm-center">تاريخ الأرشفة</th>
                    <th v-if="canFeature" class="hm-center">مرموق</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="p in pageRows" :key="p.id" class="gr-row" @click="openProject(p)">
                    <td class="hm-center ad-nowrap"><span class="ad-sec-cell"><span class="cell-chip">شعبة {{ p.section }}</span><Crown v-if="p.featured" :size="13" class="ad-row-star" /></span></td>
                    <td class="ad-proj-cell">
                      <b>{{ p.project }}</b>
                      <span class="cell-sub">{{ p.spec }} · {{ DEGREES[p.degree] }}</span>
                      <span class="pt-muted"><Users :size="13" /> {{ p.members.map((m) => m.name).join('، ') || '—' }}</span>
                      <ProjectRating :stars="p.stars" :featured="p.featured" :featured-by="p.featuredBy" :featured-at="p.featuredAt" :size="13" />
                    </td>
                    <td class="hm-center ad-nowrap">{{ p.supName }}</td>
                    <td class="hm-center ad-nowrap">{{ p.report ? formatDate(p.report.created_at) : '—' }}</td>
                    <td class="hm-center ad-nowrap">{{ formatDate(p.archivedAt) }}</td>
                    <td v-if="canFeature" class="hm-center">
                      <button type="button" :class="['pbtn is-sm ar-feature', p.featured ? 'is-green' : 'is-outline']" :aria-pressed="p.featured" :title="featuredTitle(p)" @click.stop="toggleFeatured(p)">
                        <Crown :size="14" /> {{ p.featured ? 'مرموق' : 'تصنيف كمرموق' }}
                      </button>
                      <small v-if="p.stars?.discussants" class="ad-votes" title="ترشيح المناقشين">{{ p.stars.nominations }} من {{ p.stars.discussants }}</small>
                    </td>
                  </tr>
                  <tr v-if="!visible.length"><td :colspan="canFeature ? 6 : 5" class="gr-empty">لا توجد مشاريع مطابقة</td></tr>
                </tbody>
              </table>
            </div>
          </template>
          <template #after>
            <div class="gr-sumbar">
              <span>عدد المشاريع: {{ visible.length }}</span>
              <span>المرموقة: {{ visible.filter((p) => p.featured).length }}</span>
            </div>
          </template>
        </SlideTable>
      </div>
    </section>

    <FileViewer :file="viewing" @close="viewing = null" />
  </div>
</template>

<script>
import { reportFailure } from '@/utils/reportFailure'
import { mapState } from 'pinia'
import { useAuthStore } from '@/stores/auth.store'
import { useTeamsStore } from '@/stores/teams.store'
import { Archive, ArchiveRestore, ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Crown, ExternalLink, Folder, FolderClock, FolderOpen, LayoutGrid, List, PlayCircle, Search, UserRound, Users } from 'lucide-vue-next'
import UcasLogo from '@/components/icons/UcasLogo.vue'
import ArchiveApprovals from '@/components/shared/ArchiveApprovals.vue'
import ProjectRating from '@/components/shared/ProjectRating.vue'
import ReportFiles from '@/components/shared/ReportFiles.vue'
import ErrorDetails from '@/components/ui/ErrorDetails.vue'
import SkeletonLoader from '@/components/ui/SkeletonLoader.vue'
import FileViewer from '@/components/shared/FileViewer.vue'
import SlideTable from '@/components/ui/SlideTable.vue'
import api from '@/services/api'
import { DEGREES } from '@/utils/progressData'
import { groupGender } from '@/services/adminData'
import { loadGroups } from '@/services/adminData'
import { latestReport } from '@/utils/finalReport'
import { formatDate } from '@/utils/formatters'

export default {
  name: 'ArchiveBoard',

  components: { Archive, ArchiveApprovals, ArchiveRestore, ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Crown, ErrorDetails, ExternalLink, FileViewer, Folder, FolderClock, FolderOpen, LayoutGrid, List, PlayCircle, ProjectRating, ReportFiles, Search, SkeletonLoader, SlideTable, UcasLogo, UserRound, Users },

  data() {
    return {
      DEGREES,
      viewing: null,
      archiving: false,
      record: null,
      recordError: null,
      q: '',
      view: 'all',
      layout: 'gallery',
      pageSize: 25,
      f: { spec: '', degree: '', gender: '' },
      current: null,
      loading: true,
      projects: []
    }
  },

  computed: {
    ...mapState(useAuthStore, ['userRole']),
    ...mapState(useTeamsStore, ['specializationFilterOptions']),
    canFeature() {
      return useAuthStore().userRole === 'committee'
    },
    isSup() {
      return this.userRole === 'supervisor'
    },
    report() {
      return this.current?.report || null
    },
    curIndex() {
      return this.current ? this.visible.findIndex((p) => p.id === this.current.id) : -1
    },
    promo() {
      return { kind: 'video', tag: 'فيديو', name: 'فيديو العرض', url: this.report?.video_url }
    },
    views() {
      return [
        { key: 'all', label: 'كل المشاريع', count: this.projects.length },
        { key: 'featured', label: 'المرموقة', count: this.projects.filter((p) => p.featured).length }
      ]
    },
    inView() {
      const q = this.q
      return this.projects.filter((p) =>
        (this.view === 'all' || p.featured) &&
        (!q || `${p.project} ${p.section} ${p.supName} ${p.members.map((m) => m.name).join(' ')}`.includes(q))
      )
    },
    folders() {
      const base = this.inView.filter((p) => (!this.f.degree || p.degree === this.f.degree) && (!this.f.gender || groupGender(p) === this.f.gender))
      return this.specs.map((spec) => {
        const list = base.filter((p) => p.spec === spec)
        return {
          spec,
          count: list.length,
          featured: list.filter((p) => p.featured).length,
          degrees: [...new Set(list.map((p) => DEGREES[p.degree]).filter(Boolean))].join(' · ') || '—',
          items: list.slice(0, 4).map((p) => ({ id: p.id, title: p.project, cover: p.report?.cover_url || '' }))
        }
      }).filter((x) => x.count)
    },
    specs() {
      return this.specializationFilterOptions.map((o) => o.value)
    },
    visible() {
      return this.inView.filter((p) => (!this.f.spec || p.spec === this.f.spec) && (!this.f.degree || p.degree === this.f.degree) && (!this.f.gender || groupGender(p) === this.f.gender))
    }
  },

  async created() {
    useTeamsStore().fetchOrgCatalog().catch(reportFailure('تعذّر تحميل الأقسام والتخصصات'))
    try {
      const [groups, teams] = await Promise.all([loadGroups(), api.get('/teams').then(({ data }) => data.data || data).catch(reportFailure('تعذّر تحميل التقارير النهائية', []))])
      const reports = Object.fromEntries(teams.filter((t) => t.project).map((t) => [t.project.id, latestReport(t.project)]))
      this.projects = groups.filter((g) => g.projectId && g.archivedAt).map((g) => ({ ...g, report: reports[g.projectId] || null }))
      const { spec, project } = this.$route.query
      if (spec) this.f.spec = String(spec)
      const target = project && this.projects.find((x) => [x.id, x.projectId].map(String).includes(String(project)))
      if (target) this.openProject(target)
    } catch (err) {
      this.$toast?.error(err.normalized?.message || 'تعذّر تحميل المشاريع')
    } finally {
      this.loading = false
    }
  },

  methods: {
    openInNewTab(query) {
      window.open(this.$router.resolve({ path: this.$route.path, query }).href, '_blank', 'noopener')
    },

    step(d) {
      const p = this.visible[this.curIndex + d]
      if (p) this.openProject(p)
    },

    openProject(p) {
      this.current = p
      window.scrollTo({ top: 0, behavior: 'smooth' })
      this.loadRecord(p)
    },

    async loadRecord(p) {
      this.record = null
      this.recordError = null
      try {
        const { data } = await api.get(`/projects/${p.projectId}/archive`)
        if (this.current === p) this.record = data
      } catch (err) {
        if (this.current === p) this.recordError = err.normalized
      }
    },

    formatDate,

    featuredTitle(p) {
      if (!p.featured) return 'تصنيف المشروع كمرموق (يظهر في المعرض)'
      return 'اضغط لإزالته من المرموقة ومن المعرض'
    },

    async toggleFeatured(p) {
      p.featured = !p.featured
      try {
        const { data } = await api.patch(`/projects/${p.projectId}`, { is_featured: p.featured })
        p.featuredBy = data?.featured_by?.name || ''
        p.featuredAt = data?.featured_at || ''
        this.$toast?.success(p.featured ? 'صُنّف المشروع كمرموق ويظهر في المعرض' : 'أُزيل من المعرض')
      } catch (err) {
        p.featured = !p.featured
        this.$toast?.error(err.normalized?.message || 'تعذّر تحديث التصنيف')
      }
    },

    async unarchive() {
      const p = this.current
      this.archiving = true
      try {
        await api.delete(`/projects/${p.projectId}/archive`)
        this.projects = this.projects.filter((x) => x.id !== p.id)
        this.current = null
        this.$toast?.success(`أُعيد «${p.project}» إلى مشاريع بانتظار الأرشفة`)
      } catch (err) {
        this.$toast?.error(err.normalized?.message)
      } finally {
        this.archiving = false
      }
    }
  }
}
</script>

<style scoped>
.ab-queue { margin-inline-start: auto; }
.ab-date { font-size: 13px; font-weight: 600; color: var(--color-text-600); }
.ab-record { margin-top: 20px; }
.ab-reason { margin-bottom: 14px; padding: 12px 16px; border-radius: 4px; font-size: 14px; line-height: 1.8; color: var(--color-text-900); background: var(--color-bg); box-shadow: inset -4px 0 0 var(--color-warning), inset 0 0 0 1px var(--color-border); }
.ab-reason b { display: block; font-size: 13px; color: var(--color-text-600); }
</style>
