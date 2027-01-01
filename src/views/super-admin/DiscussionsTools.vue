<template>
  <div class="dash dp-page">
    <section id="dp-settings" class="dash-card">
      <div class="dash-card-head dp-set-head">
        <button type="button" class="dp-set-toggle" :aria-expanded="settingsOpen || !plan.length" @click="settingsOpen = !settingsOpen">
          <span class="dp-set-titles">
            <h3>إعدادات الجدولة</h3>
            <small class="dp-set-count">{{ loading ? 'جارٍ التحميل…' : `${groups.length} مجموعة لها مشروع` }}</small>
          </span>
          <ChevronDown v-if="plan.length" :size="18" :class="['dp-set-caret', settingsOpen && 'is-open']" />
        </button>
        <div class="dp-set-actions">
          <button type="button" class="pbtn is-outline dp-add-ex" @click="addEx.open = true"><UserPlus :size="16" /> مناقش خارجي</button>
          <button type="button" class="pbtn is-cyan dp-gen-btn" :disabled="loading || !!badWindows.length" @click="generate"><CalendarPlus :size="17" /> {{ plan.length ? 'إعادة توليد الجدول' : 'توليد الجدول' }}</button>
        </div>
      </div>

      <div v-show="!loading && (settingsOpen || !plan.length)" class="dp-set-body">
      <div class="dp-dept-bar">
        <span class="dp-dept-label"><Users :size="17" /> القسم المستهدف للتوليد</span>
        <select v-model="genDept" class="ev-input dp-dept-select" aria-label="قسم التوليد">
          <option value="">كل الأقسام</option>
          <option v-for="d in deptChoices" :key="d.name" :value="d.name" :disabled="!d.groups">{{ d.name }} ({{ d.groups ? `${d.groups} مجموعة` : 'لا مجموعات لها مشروع' }})</option>
        </select>
        <small>تُملأ كل قاعة حتى نهاية وقتها قبل فتح القاعة التالية، حسب ترتيب القاعات أدناه. عند اختيار قسم واحد تبقى مواعيد باقي الأقسام كما هي.</small>
      </div>
      <div class="dp-blocks">
        <fieldset class="dp-block">
          <legend><span class="dp-no">1</span><CalendarDays :size="17" /> الأيام<small>يوم لكل تخصّص (طلاب/طالبات)؛ اجعل تاريخين متساويين لدمج تخصّصين بيوم واحد</small></legend>
          <div v-if="dayKeys.length" class="dp-days">
            <div v-for="g in dayGroups" :key="g.specId" class="dp-day-row">
              <span class="dp-day-spec" :title="g.spec">{{ g.spec }}</span>
              <div class="dp-day-fields">
                <label v-for="it in g.items" :key="it.key" class="dp-day-field">
                  <span :class="['dp-day-gender', it.gender === 'female' ? 'is-f' : 'is-m']">{{ it.genderLabel }}</span>
                  <input v-model="s.days[it.key]" type="date" :aria-label="`يوم ${g.spec} — ${it.genderLabel}`">
                </label>
              </div>
            </div>
          </div>
          <p v-else class="dp-note">لا تخصّصات في القسم المستهدف — اختر قسمًا فيه مجموعات.</p>
        </fieldset>

        <fieldset class="dp-block">
          <legend><span class="dp-no">2</span><Clock :size="17" /> مدة المناقشة والاستراحة</legend>
          <div class="dp-form">
            <label class="pfield"><span>مدة الدبلوم (دقيقة)</span><input v-model.number="s.durations.diploma" type="number" min="5" step="5"></label>
            <label class="pfield"><span>مدة البكالوريوس (دقيقة)</span><input v-model.number="s.durations.bachelor" type="number" min="5" step="5"></label>
          </div>
          <label class="gp-check dp-break-toggle"><input v-model="s.breakOn" type="checkbox"> استراحة (اختياري)</label>
          <div v-if="s.breakOn" class="dp-form">
            <label class="pfield"><span>الاستراحة من</span><input v-model="s.breakFrom" type="time"></label>
            <label class="pfield"><span>إلى</span><input v-model="s.breakTo" type="time"></label>
          </div>
        </fieldset>

        <fieldset class="dp-block dp-block-wide">
          <legend><span class="dp-no">3</span><DoorOpen :size="17" /> القاعات حسب مكان تواجد المجموعات<small>قاعات كل منطقة وساعاتها الملزمة</small></legend>
          <div class="dp-rooms">
            <div v-for="(label, key) in REGIONS" :key="key" class="dp-room-row">
              <span class="dp-room-label">{{ label }}<small>{{ regionCount(key) }} مجموعة</small></span>
              <div class="dp-chips">
                <span v-for="r in s.rooms[key]" :key="r" class="tk-picked-chip">
                  <span dir="ltr">{{ r }}</span>
                  <button type="button" :aria-label="`حذف القاعة ${r}`" @click="removeRoom(key, r)"><X :size="14" /></button>
                </span>
                <input
                  v-model.trim="roomDraft[key]" type="text" class="dp-chip-input" :placeholder="s.rooms[key].length ? 'إضافة قاعة…' : 'اكتب اسم القاعة ثم Enter'"
                  @keydown.enter.prevent="addRoom(key)" @keydown="[',', '،'].includes($event.key) && ($event.preventDefault(), addRoom(key))" @blur="addRoom(key)"
                >
              </div>
              <div :class="['dp-window', badWindows.includes(key) && 'is-invalid']" :title="'ساعات ملزمة لمجموعات ' + label">
                <span>من <b class="as-req">*</b></span><input v-model="s.windows[key].start" type="time" class="ev-input" required :aria-label="`بداية مناقشات ${label}`">
                <span>إلى <b class="as-req">*</b></span><input v-model="s.windows[key].end" type="time" class="ev-input" required :aria-label="`نهاية مناقشات ${label}`">
              </div>
            </div>
          </div>
          <small v-if="badWindows.length" class="dp-note is-bad">حدّد ساعات صحيحة (من قبل إلى) لـ: {{ badWindows.map((k) => REGIONS[k]).join('، ') }}</small>
        </fieldset>

        <fieldset class="dp-block dp-block-wide">
          <legend><span class="dp-no">4</span><Users :size="17" /> من يناقش؟<small>لا يناقش المشرف شُعبه، ولا يناقش غيرها وقت مناقشة مجموعته</small></legend>
          <div class="dp-expick">
            <div class="dp-expick-head">
              <span>المناقشون المتاحون <b>({{ examinerPicks.length }})</b></span>
              <button type="button" class="pbtn is-outline is-sm" @click="toggleAllExaminers">{{ examinerPicks.length >= examinerAll.length ? 'إلغاء الكل' : 'تحديد الكل' }}</button>
            </div>
            <p v-if="!examinerAll.length" class="dp-note">جارٍ تحميل المناقشين…</p>
            <div v-for="grp in examinerOptions" :key="grp.label" class="dp-expick-grp">
              <b class="dp-expick-label">{{ grp.label }}</b>
              <div class="dp-expick-chips">
                <label v-for="e in grp.items" :key="e.id" :class="['gp-item dp-expick-chip', pickedSet.has(e.id) && 'is-on']">
                  <input type="checkbox" :value="e.id" v-model="examinerPicks"><span>{{ e.name }}</span>
                </label>
              </div>
            </div>
            <small class="dp-note">يُوزَّع التوليد من المحدَّدين فقط، ولا يُسنَد مشرف لمناقشة إحدى شُعبه.</small>
          </div>
        </fieldset>
      </div>

      <div class="dp-capacity">
        <div v-for="c in capacity" :key="c.key" :class="['dp-cap', c.ok ? 'is-ok' : 'is-bad']">
          <div class="dp-cap-head">
            <span class="dp-cap-ic"><CalendarDays :size="18" /></span>
            <b>يوم {{ c.label }}</b>
            <span class="mono">{{ c.date || '—' }}</span>
            <span v-if="!c.ok" class="dp-cap-state is-bad">الوقت غير كافٍ</span>
          </div>
          <div class="dp-cap-num"><b>{{ c.groups }}</b> مجموعة · تحتاج <b>{{ hoursLabel(c.need) }}</b> من <b>{{ hoursLabel(c.have) }}</b></div>
          <div class="dp-cap-bar"><span :style="{ width: Math.min(100, c.have ? (c.need / c.have) * 100 : 100) + '%' }" /></div>
        </div>
      </div>

      </div>
    </section>

    <section v-if="!loading && !plan.length" class="dash-card dp-empty">
      <CalendarPlus :size="34" />
      <h3>ابدأ ببناء جدول المناقشات</h3>
      <p>بعد ضبط الأيام والمدة والقاعات في الإعدادات بالأعلى، اضغط <b>«توليد الجدول»</b> ليُبنى جدول بلا تعارضات.
        عندها يظهر لكل مجموعة <b>اختيار المناقشَين</b> (من المشرفين ولجنة الإشراف والمناقشين الخارجيين)، و<b>فلتر القسم</b>، مع كشف التعارض فورًا — وكلها قابلة للتعديل.</p>
      <p class="dp-empty-sub">تقدر كمان تضيف <b>مناقشًا خارجيًا</b> (ليس مشرفًا ولا لجنة) من زر «مناقش خارجي» بالأعلى ليصبح متاحًا في القوائم.</p>
      <button type="button" class="pbtn is-cyan" :disabled="!!badWindows.length" @click="generate"><CalendarPlus :size="17" /> توليد الجدول</button>
      <small v-if="badWindows.length" class="dp-empty-warn">حدّد ساعات المكان لـ {{ badWindows.map((k) => REGIONS[k]).join('، ') }} أولًا</small>
    </section>

    <section v-if="plan.length" id="dp-table" class="dash-card">
      <div class="dash-card-head dp-table-head">
        <h3>جدول المناقشات</h3>
        <div class="dp-tablebar">
          <div class="dp-publish-row">
            <button type="button" class="pbtn is-green dp-publish-go" :disabled="!!conflictCount || saving" :title="conflictCount ? 'عالج التعارضات أولًا' : ''" @click="publish"><Send :size="16" /> نشر للمشرفين</button>
            <button type="button" class="pbtn is-outline" :disabled="saving" @click="saveDraft"><Save :size="16" /> {{ saving ? 'جارٍ الحفظ…' : 'حفظ كمسودة' }}</button>
          </div>
          <div class="dp-export-row">
            <button type="button" class="pbtn is-outline" :disabled="busy" @click="printPlan"><Printer :size="16" /> طباعة الجدول</button>
            <button type="button" class="pbtn is-outline" :disabled="busy" @click="openRoomPrint"><DoorOpen :size="16" /> طباعة حسب القاعات</button>
            <button type="button" class="pbtn is-outline" :disabled="busy" @click="downloadWord"><FileText :size="16" /> Word</button>
            <button type="button" class="pbtn is-outline" :disabled="busy" @click="downloadExcel"><FileSpreadsheet :size="16" /> Excel</button>
            <label class="pbtn is-outline dp-upload"><Upload :size="16" /> إعادة رفع Excel<input type="file" accept=".xlsx" hidden @change="reupload"></label>
          </div>
        </div>
      </div>

      <div class="dp-kpis">
        <div v-for="k in kpis" :key="k.label" :class="['dp-kpi', k.tone]"><b>{{ k.value }}</b><span>{{ k.label }}</span></div>
      </div>

      <div class="dp-usage">
        <div v-for="d in roomUsage" :key="d.date" class="dp-usage-day">
          <b class="mono" dir="ltr">{{ d.date }}</b>
          <button v-for="u in d.rooms" :key="u.room" type="button" class="dp-usage-room" :title="`${u.count} مناقشة من ${u.from} إلى ${u.to}`" @click="showRoom(d.date, u.room)">
            <span><b dir="ltr">{{ u.room }}</b> {{ u.count }} مناقشة · {{ u.percent }}%</span>
            <i :style="{ width: `${u.percent}%` }" />
          </button>
        </div>
      </div>

      <nav class="dp-depts" aria-label="الأقسام">
        <button type="button" :class="!deptFilter && 'is-active'" @click="deptFilter = ''">كل الأقسام <span>{{ plan.length }}</span></button>
        <button v-for="d in deptChoices" :key="d.name" type="button" :disabled="!d.planned" :class="deptFilter === d.name && 'is-active'" :title="d.planned ? '' : d.groups ? 'لم تُجدول مجموعات هذا القسم بعد' : 'لا توجد في هذا القسم مجموعات لها مشروع'" @click="deptFilter = d.name">
          {{ d.name }} <span>{{ d.planned || 'غير متوفر' }}</span>
        </button>
      </nav>

      <div v-if="conflictCount" class="dp-issues">
        <AlertTriangle :size="18" />
        <span v-for="it in issueSummary" :key="it.label"><b>{{ it.count }}</b> {{ it.label }}</span>
        <button type="button" class="pbtn is-outline is-sm" @click="onlyConflicts = !onlyConflicts">{{ onlyConflicts ? 'عرض الكل' : 'عرض المتعارضة فقط' }}</button>
      </div>

      <div class="dp-toolbar gr-filters">
        <nav class="hm-tabs" aria-label="طريقة العرض">
          <button type="button" :class="view === 'list' && 'is-active'" @click="view = 'list'"><List :size="15" /> قائمة</button>
          <button type="button" :class="view === 'rooms' && 'is-active'" @click="view = 'rooms'"><LayoutGrid :size="15" /> حسب القاعات</button>
        </nav>
        <label class="gr-pick">
          <select v-model="day" class="gr-select" aria-label="اليوم">
            <option v-for="t in dayTabs" :key="t.value" :value="t.value">{{ t.label }}</option>
          </select>
        </label>
        <label v-if="view === 'list'" class="gr-pick">
          <select v-model="roomFilter" class="gr-select" aria-label="القاعة">
            <option value="">كل القاعات</option>
            <option v-for="r in allRooms" :key="r" :value="r">{{ r }}</option>
          </select>
        </label>
      </div>

      <template v-if="view === 'list'">
      <div class="pt-wrap dp-scroll dp-review-scroll">
        <table class="pt dp-table">
          <thead>
            <tr><th>المجموعة</th><th>الفئة والمكان</th><th>الموعد</th><th>القاعة</th><th>المناقشان</th><th>ملاحظات</th></tr>
          </thead>
          <tbody v-for="r in visiblePlan" :key="r.id" :data-row="r.id" :class="conflicts[r.id] && 'is-conflict'">
            <tr>
              <td class="dp-group">
                <button type="button" class="cell-chip" title="تفاصيل المناقشة" @click="detail = r">{{ r.g.section }}</button>
                <span class="dp-meta"><button type="button" class="dp-suplink" title="معلومات المشرف" @click="openSup(r.g.supId)">{{ supName(r.g.supId) }}</button>{{ r.g.spec }} · {{ DEGREES[r.g.degree] }} · {{ r.g.members.length }} طلاب</span>
              </td>
              <td class="dp-stack">
                <select v-model="r.gender" class="ev-input" aria-label="الفئة" @change="r.date = dayOf(r)">
                  <option value="female">طالبات</option><option value="male">طلاب</option>
                </select>
                <select v-model="r.region" class="ev-input" aria-label="مكان التواجد" @change="r.room = roomsOf(r.region).includes(r.room) ? r.room : ''">
                  <option v-for="(l, k) in REGIONS" :key="k" :value="k">{{ l }}</option>
                </select>
              </td>
              <td class="dp-stack">
                <input v-model="r.date" type="date" class="ev-input" aria-label="التاريخ">
                <input v-model="r.time" type="time" class="ev-input" aria-label="الوقت">
              </td>
              <td>
                <select v-model="r.room" class="ev-input dp-room" aria-label="القاعة">
                  <option value="">—</option>
                  <option v-for="room in new Set([...roomsOf(r.region), r.room].filter(Boolean))" :key="room" :value="room">{{ room }}</option>
                </select>
              </td>
              <td class="dp-stack dp-examiners">
                <select v-for="k in [0, 1]" :key="k" v-model="r.examiners[k]" class="ev-input" :aria-label="k ? 'المناقش الثاني' : 'المناقش الأول'">
                  <option :value="null">{{ k ? 'المناقش الثاني' : 'المناقش الأول' }}</option>
                  <optgroup v-for="grp in examinerOptions" :key="grp.label" :label="grp.label">
                    <option v-for="sp in grp.items" :key="sp.id" :value="sp.id" :disabled="sp.id === r.g.supId">
                      {{ sp.name }}{{ sp.id === r.g.supId ? ' (المشرف)' : isBusy(sp.id, r) ? ' (مشغول)' : '' }}
                    </option>
                  </optgroup>
                </select>
              </td>
              <td><input v-model.trim="r.note" type="text" class="ev-input" placeholder="مثال: Online"></td>
            </tr>
            <tr v-if="conflicts[r.id]" class="dp-why">
              <td colspan="6">
                <div class="dp-why-msg"><AlertTriangle :size="14" /><span>{{ conflicts[r.id].join(' · ') }}</span></div>
                <div class="dp-free">
                  <span>الأوقات المتاحة في القاعات ({{ dayOf(r) }}):</span>
                  <button v-for="o in freeSlots(r)" :key="o.room + o.time" type="button" class="dp-free-opt" :title="`نقل المناقشة إلى ${o.room} الساعة ${o.time}`" @click="applySlot(r, o)">
                    <b dir="ltr">{{ o.time }}</b> <span dir="ltr">{{ o.room }}</span>
                  </button>
                  <em v-if="!freeSlots(r).length">لا يوجد وقت متاح لكل الأطراف — غيّر المناقشين أو وسّع ساعات المكان</em>
                </div>
              </td>
            </tr>
            <tr v-else-if="notices[r.id]" class="dp-why is-notice">
              <td colspan="6"><div class="dp-why-msg"><AlertTriangle :size="14" /><span>{{ notices[r.id].join(' · ') }}</span></div></td>
            </tr>
          </tbody>
          <tbody v-if="!visiblePlan.length"><tr><td colspan="6" class="gr-empty">لا توجد مناقشات مطابقة</td></tr></tbody>
        </table>
      </div>
      </template>

      <div v-else class="dp-grid-wrap">
        <p v-if="!gridDay" class="pt-muted">اختر يومًا لعرض شبكة القاعات.</p>
        <table v-else class="dp-grid">
          <thead><tr><th>الوقت</th><th v-for="room in gridRooms" :key="room" dir="ltr">{{ room }}</th></tr></thead>
          <tbody>
            <tr v-for="t in gridTimes" :key="t">
              <th class="mono">{{ t }}</th>
              <td v-for="room in gridRooms" :key="room">
                <div v-for="r in cell(t, room)" :key="r.id" :class="['dp-slot', conflicts[r.id] && 'is-conflict']" role="button" tabindex="0" :title="(conflicts[r.id] || []).join(' · ') || 'تفاصيل المناقشة'" @click="detail = r" @keydown.enter="detail = r">
                  <b>{{ r.g.section }}</b>
                  <span>المشرف: {{ supName(r.g.supId) }}</span>
                  <span>{{ r.examiners.filter(Boolean).map(supName).join('، ') || 'بلا مناقشين' }}</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <p v-if="unscheduled.length" class="dp-unsched">
          <b>بلا موعد ({{ unscheduled.length }}):</b>
          <span v-for="r in unscheduled" :key="r.id" class="tk-picked-chip">{{ r.g.section }}</span>
        </p>
      </div>

    </section>

    <section v-if="plan.length" class="dash-card">
      <div class="dash-card-head">
        <h3>جدول مناقشات الدكتور<small class="dp-head-note">المناقشات التي يحضرها مناقِشًا (لا تُعرض مجموعاته التي يُشرف عليها)</small></h3>
        <span class="dash-chip">{{ published ? `آخر نشر: ${published.at}` : 'لم يُنشر بعد' }}</span>
      </div>
      <template v-if="published">
        <div class="gr-filters dp-sup-bar">
          <label class="gr-pick">
            <select v-model="supView" class="gr-select" aria-label="المشرف" @change="supRoom = ''">
              <option v-for="sp in supList" :key="sp.id" :value="sp.id">{{ sp.name }}</option>
            </select>
          </label>
          <label class="gr-pick">
            <select v-model="supRoom" class="gr-select" aria-label="القاعة">
              <option value="">كل القاعات</option>
              <option v-for="rm in supRooms" :key="rm" :value="rm">{{ rm }}</option>
            </select>
          </label>
        </div>
        <SlideTable :rows="supSchedule" :size="5" :label="'المناقشات'">
          <template #default="{ rows: shown }">
          <div class="gr-table-wrap">
            <table class="gr-table">
              <thead><tr><th>التاريخ</th><th>الوقت</th><th>القاعة</th><th>المجموعة</th><th>المشرف</th><th>المناقش الأول</th><th>المناقش الثاني</th></tr></thead>
              <tbody>
                <tr v-for="r in shown" :key="r.id" class="is-link" @click="detail = plan.find((x) => x.id === r.id) || null">
                  <td><span class="mono">{{ r.date }}</span></td>
                  <td><span class="mono">{{ r.time }}</span></td>
                  <td>{{ r.room }}</td>
                  <td class="pt-strong">{{ r.section }}</td>
                  <td v-for="(pid, k) in [r.supId, ...r.examiners]" :key="k" :class="pid === supView && 'dp-me'">{{ pid ? supName(pid) : '—' }}</td>
                </tr>
                <tr v-if="!supSchedule.length"><td colspan="7" class="gr-empty">لا توجد مناقشات لهذا المشرف</td></tr>
              </tbody>
            </table>
          </div>
          </template>
          <template #after>
            <div class="gr-sumbar dp-sumbar">
              <span>عدد المناقشات: {{ supSchedule.length }}</span>
              <span>القاعات: {{ [...new Set(supSchedule.map((r) => r.room))].join('، ') }}</span>
              <span>الأيام: {{ [...new Set(supSchedule.map((r) => r.date))].length }}</span>
            </div>
          </template>
        </SlideTable>
      </template>
      <p v-else class="pt-muted">بعد توليد الجدول ومعالجة التعارضات اضغط "نشر للمشرفين" ليظهر لكل مشرف جدول مناقشاته ومواعيده.</p>
    </section>

    <BaseModal :model-value="!!detail" :title="detail ? `مناقشة المجموعة ${detail.g.section}` : ''" :description="detail?.g.project || ''" size="lg" @update:model-value="!$event && (detail = null)">
      <div v-if="detail" class="dd">
        <div class="dd-tags">
          <span :class="['cell-state', detail.status === 'confirmed' ? 'is-done' : 'is-active']">{{ detail.status === 'confirmed' ? 'منشورة' : 'بانتظار النشر' }}</span>
          <span :class="['cell-state', conflicts[detail.id] ? 'is-bad' : 'is-done']">{{ conflicts[detail.id] ? `${conflicts[detail.id].length} تعارض` : 'بلا تعارض' }}</span>
          <span class="cell-state">{{ DEGREES[detail.g.degree] }}</span>
          <span class="cell-state">{{ detail.gender === 'female' ? 'طالبات' : 'طلاب' }}</span>
        </div>

        <div class="dd-when">
          <div><CalendarDays :size="18" /><span>التاريخ</span><b class="mono">{{ detail.date || '—' }}</b></div>
          <div><Clock :size="18" /><span>الوقت</span><b class="mono" dir="ltr">{{ detail.time ? `${detail.time} – ${fromMin(toMin(detail.time) + durOf(detail))}` : '—' }}</b></div>
          <div><DoorOpen :size="18" /><span>القاعة</span><b dir="ltr">{{ detail.room || '—' }}</b></div>
          <div><MapPin :size="18" /><span>المكان</span><b>{{ REGIONS[detail.region] }}</b></div>
        </div>

        <dl class="prd-kv dd-kv">
          <div><dt>المشرف</dt><dd>{{ supName(detail.g.supId) }}</dd></div>
          <div><dt>المناقش الأول</dt><dd>{{ detail.examiners[0] ? supName(detail.examiners[0]) : '—' }}</dd></div>
          <div><dt>المناقش الثاني</dt><dd>{{ detail.examiners[1] ? supName(detail.examiners[1]) : '—' }}</dd></div>
          <div><dt>التخصص</dt><dd>{{ detail.g.spec || '—' }}</dd></div>
          <div><dt>مدة المناقشة</dt><dd>{{ durOf(detail) }} دقيقة</dd></div>
          <div v-if="detail.note"><dt>ملاحظات</dt><dd>{{ detail.note }}</dd></div>
        </dl>

        <div>
          <h4 class="pr-h">الطلاب ({{ detail.g.members.length }})</h4>
          <ul class="rv-members">
            <li v-for="m in detail.g.members" :key="m.id"><span class="rv-avatar">{{ (m.name || '?').charAt(0) }}</span><span>{{ m.name }}</span></li>
          </ul>
        </div>

        <div v-if="conflicts[detail.id]" class="palert is-warning dd-conflicts">
          <b>التعارضات:</b>
          <ul><li v-for="(c, i) in conflicts[detail.id]" :key="i">{{ c }}</li></ul>
          <div class="dp-free">
            <span>الأوقات المتاحة في القاعات ({{ dayOf(detail) }}):</span>
            <button v-for="o in freeSlots(detail)" :key="o.room + o.time" type="button" class="dp-free-opt" @click="applySlot(detail, o)">
              <b dir="ltr">{{ o.time }}</b> <span dir="ltr">{{ o.room }}</span>
            </button>
            <em v-if="!freeSlots(detail).length">لا يوجد وقت متاح لكل الأطراف</em>
          </div>
        </div>
      </div>
      <template #footer>
        <button type="button" class="pbtn is-outline" @click="detail = null">إغلاق</button>
        <button type="button" class="pbtn is-cyan" @click="editDetail"><Pencil :size="16" /> تعديل في الجدول</button>
      </template>
    </BaseModal>

    <BaseModal :model-value="!!supSel" :title="supSel ? supSel.name : ''" size="md" @update:model-value="!$event && (supSel = null)">
      <div v-if="supSel" class="pbm">
        <div class="pbm-stats">
          <div class="pbm-stat"><span>مجموعاته</span><b>{{ supStats.groups }}</b></div>
          <div class="pbm-stat"><span>يناقش</span><b>{{ supStats.examining }}</b></div>
        </div>
        <dl class="pbm-kv dp-supkv">
          <div><dt>التخصص</dt><dd>{{ supSel.spec || '—' }}</dd></div>
          <div v-if="supSel.employee_number"><dt>الرقم الوظيفي</dt><dd>{{ supSel.employee_number }}</dd></div>
          <div v-if="supSel.email"><dt>البريد الإلكتروني</dt><dd dir="ltr">{{ supSel.email }}</dd></div>
          <div v-if="supSel.whatsapp"><dt>واتساب</dt><dd dir="ltr">{{ supSel.whatsapp }}</dd></div>
        </dl>
      </div>
    </BaseModal>

    <BaseModal v-model="roomPrint.open" title="طباعة جدول المناقشات حسب القاعات" size="md">
      <div class="dp-print">
        <div class="dp-rp-field">
          <span class="dp-rp-label">اليوم</span>
          <BaseSelect v-model="roomPrint.day" :options="dayTabs" aria-label="اليوم" @change="roomPrint.rooms = [...printableRooms]" />
        </div>
        <div class="dp-rp-field">
          <div class="dp-rp-head">
            <span class="dp-rp-label">القاعات</span>
            <span class="dp-rp-count"><b>{{ roomPrint.rooms.length }}</b> من {{ printableRooms.length }}</span>
          </div>
          <template v-if="printableRooms.length">
            <label class="dp-rp-all">
              <input type="checkbox" :checked="roomPrint.rooms.length === printableRooms.length" @change="roomPrint.rooms = roomPrint.rooms.length === printableRooms.length ? [] : [...printableRooms]">
              <span>تحديد كل القاعات</span>
            </label>
            <div class="dp-rp-rooms">
              <label v-for="room in printableRooms" :key="room" :class="['dp-rp-opt', roomPrint.rooms.includes(room) && 'is-on']">
                <input v-model="roomPrint.rooms" type="checkbox" :value="room">
                <b dir="ltr">{{ room }}</b>
                <span class="dp-rp-n">{{ roomCount(room) }} مناقشة</span>
              </label>
            </div>
          </template>
          <p v-else class="pt-muted dp-rp-empty">لا قاعات بها مناقشات في هذا اليوم.</p>
        </div>
        <div v-if="conflictCount" class="palert is-warning dp-rp-warn">في الجدول {{ conflictCount }} تعارض — ستُطبع المواعيد كما هي.</div>
      </div>
      <template #footer>
        <button type="button" class="pbtn is-outline" @click="roomPrint.open = false">إلغاء</button>
        <button type="button" class="pbtn is-cyan" :disabled="!roomPrint.rooms.length || busy" @click="wordRooms"><FileText :size="16" /> Word</button>
        <button type="button" class="pbtn is-green" :disabled="!roomPrint.rooms.length || busy" @click="printRooms"><Printer :size="16" /> {{ busy ? 'جارٍ التجهيز…' : `طباعة ${roomPrint.rooms.length} قاعة` }}</button>
      </template>
    </BaseModal>

    <BaseModal v-model="addEx.open" title="إضافة مناقش خارجي" description="يُضاف لقائمة المناقشين ويبقى متاحًا في المناقشات القادمة" size="md">
      <div class="dp-form">
        <label class="pfield"><span>الاسم <b class="as-req">*</b></span><input v-model.trim="addEx.name" type="text" placeholder="اسم المناقش" @keydown.enter.prevent="addExaminer"></label>
        <label class="pfield"><span>اللقب (اختياري)</span><input v-model.trim="addEx.title" type="text" placeholder="مثال: د."></label>
        <label class="pfield"><span>واتساب (اختياري)</span><input v-model.trim="addEx.whatsapp" type="tel" dir="ltr" placeholder="9705xxxxxxxx"></label>
      </div>
      <template #footer>
        <button type="button" class="pbtn is-outline" @click="addEx.open = false">إلغاء</button>
        <button type="button" class="pbtn is-green" :disabled="!addEx.name.trim() || addEx.saving" @click="addExaminer"><UserPlus :size="16" /> {{ addEx.saving ? 'جارٍ الإضافة…' : 'إضافة' }}</button>
      </template>
    </BaseModal>
  </div>
</template>

<script>
import { reportRejected } from '@/utils/reportFailure'
import SlideTable from '@/components/ui/SlideTable.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import { CalendarPlus, Printer, FileSpreadsheet, FileText, Upload, Send, Save, Clock, CalendarDays, DoorOpen, X, AlertTriangle, List, LayoutGrid, MapPin, Pencil, ChevronDown, UserPlus, Users } from 'lucide-vue-next'
import { exportStyledExcel } from '@/utils/exportReport'
import { exportPlanPdf, exportRoomsPdf, exportDiscussionsDoc } from '@/utils/ucasReports'
import { DEGREES, REGIONS } from '@/utils/progressData'
import api from '@/services/api'
import { loadGroups, loadSupervisors, loadDiscussions, groupGender, groupRegion } from '@/services/adminData'
import { useExaminersStore } from '@/stores/examiners.store'
import { buildSchedule, overlaps, sameRoomPairs } from '@/utils/discussionScheduler'
import { fileProblem } from '@/utils/uploadRules'

const EXTERNAL_BASE = 1_000_000

const toMin = (hhmm) => {
  const [h, m] = String(hhmm || '0:0').split(':').map(Number)
  return h * 60 + m
}
const pad = (n) => String(n).padStart(2, '0')
const fromMin = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
const h12 = (m) => `${pad(Math.floor(m / 60) % 12 || 12)}:${pad(m % 60)}`
const CITY = { gaza: 'غزة', middle: 'وسط غزة', south: 'خانيونس' }

export default {
  name: 'DiscussionsTools',

  components: { SlideTable, BaseModal, BaseSelect, CalendarPlus, Printer, FileSpreadsheet, FileText, Upload, Send, Save, Clock, CalendarDays, DoorOpen, X, AlertTriangle, List, LayoutGrid, MapPin, Pencil, ChevronDown, UserPlus, Users },

  data() {
    return {
      DEGREES, REGIONS,
      loading: true,
      saving: false,
      groups: [],
      supList: [],
      examinerExtras: [],
      addEx: { open: false, name: '', title: '', whatsapp: '', saving: false },
      genDept: '',
      examinerPicks: [],
      s: {
        durations: { diploma: 15, bachelor: 30 },
        breakOn: false, breakFrom: '12:30', breakTo: '13:00',
        days: {},
        rooms: { gaza: ['E504', 'E506', 'E304'], middle: [], south: ['S101', 'S102'] },
        roomHours: {
          E504: { start: '09:00', end: '14:00' }, E506: { start: '09:00', end: '14:00' }, E304: { start: '09:00', end: '14:00' },
          S101: { start: '10:00', end: '13:00' }, S102: { start: '10:00', end: '13:00' }
        },
        windows: { gaza: { start: '09:00', end: '14:00' }, middle: { start: '09:00', end: '14:00' }, south: { start: '10:00', end: '13:00' } }
      },
      settingsOpen: (() => { try { return localStorage.getItem('dp-settings-open') === '1' } catch { return false } })(),
      detail: null,
      supSel: null,
      roomDraft: { gaza: '', middle: '', south: '' },
      view: 'list',
      onlyConflicts: false,
      roomPrint: { open: false, day: '', rooms: [] },
      plan: [],
      day: '',
      roomFilter: '',
      deptFilter: '',
      busy: false,
      departments: [],
      occupied: [],
      published: null,
      supRoom: '',
      supView: null
    }
  },

  computed: {
    dayKeys() {
      const scope = this.genDept
      const source = this.plan.length
        ? this.plan.map((r) => ({ specId: r.g.specId, spec: r.g.spec, gender: r.gender }))
        : this.groups.filter((g) => !scope || g.dept === scope).map((g) => ({ specId: g.specId, spec: g.spec, gender: groupGender(g) }))
      const seen = new Map()
      for (const x of source) {
        const key = `${x.gender}-s${x.specId ?? 'none'}`
        if (!seen.has(key)) seen.set(key, { key, specId: x.specId ?? null, spec: x.spec || 'تخصّص غير محدد', gender: x.gender, label: `${x.spec || 'تخصّص غير محدد'} — ${x.gender === 'female' ? 'طالبات' : 'طلاب'}` })
      }
      return [...seen.values()].sort((a, b) => a.label.localeCompare(b.label, 'ar'))
    },

    dayGroups() {
      const m = new Map()
      this.dayKeys.forEach((d) => {
        const sid = d.specId ?? 'none'
        if (!m.has(sid)) m.set(sid, { specId: sid, spec: d.spec, items: [] })
        m.get(sid).items.push({ key: d.key, gender: d.gender, genderLabel: d.gender === 'female' ? 'طالبات' : 'طلاب' })
      })
      return [...m.values()]
    },

    dayTabs() {
      const byDate = {}
      this.dayKeys.forEach((d) => {
        const date = this.s.days[d.key]
        if (!date) return
        ;(byDate[date] = byDate[date] || []).push(d.label)
      })
      return [{ value: '', label: 'كل الأيام' }, ...Object.entries(byDate).sort(([a], [b]) => a.localeCompare(b)).map(([date, labels]) => ({ value: date, label: labels.length === 1 ? `${labels[0]} — ${date}` : date }))]
    },

    badWindows() {
      return Object.keys(REGIONS).filter((k) => {
        const w = this.s.windows[k]
        const used = this.s.rooms[k].length || this.regionCount(k)
        return used && (!w.start || !w.end || toMin(w.start) >= toMin(w.end))
      })
    },

    roomTotal() {
      return Object.values(this.s.rooms).flat().length
    },

    allRooms() {
      return [...new Set(this.plan.map((r) => r.room).filter(Boolean))]
    },

    deptChoices() {
      const count = (names) => names.reduce((m, name) => ({ ...m, [name]: (m[name] || 0) + 1 }), {})
      const groups = count(this.groups.map((g) => g.dept))
      const planned = count(this.plan.map((r) => r.g.dept))
      return [...new Set([...this.departments, ...Object.keys(groups)])].filter(Boolean).map((name) => ({ name, groups: groups[name] || 0, planned: planned[name] || 0 }))
    },

    takenSlots() {
      return this.occupied.map((o) => ({
        date: o.date, room: o.place, start: toMin(o.time), end: toMin(o.time) + o.duration, supId: o.supervisor_id,
        examiners: o.examiners.map((name) => this.idByName.get(name)).filter(Boolean)
      }))
    },

    roomUsage() {
      const days = {}
      this.plan.filter((r) => r.date && r.time && r.room && (!this.day || r.date === this.day)).forEach((r) => {
        const room = ((days[r.date] ||= {})[r.room] ||= { room: r.room, region: r.region, count: 0, minutes: 0, start: Infinity, end: 0 })
        const start = toMin(r.time)
        room.count += 1
        room.minutes += this.durOf(r)
        room.start = Math.min(room.start, start)
        room.end = Math.max(room.end, start + this.durOf(r))
      })
      const [breakFrom, breakTo] = this.breakRange || [0, 0]
      return Object.entries(days).sort(([a], [b]) => a.localeCompare(b)).map(([date, rooms]) => ({
        date,
        rooms: Object.values(rooms).map((u) => {
          const [from, to] = this.roomWindow(u.room, u.region)
          const open = Math.max(u.minutes, to - from - Math.max(0, Math.min(to, breakTo) - Math.max(from, breakFrom)))
          return { room: u.room, count: u.count, from: fromMin(u.start), to: fromMin(u.end), percent: Math.round((u.minutes / open) * 100) }
        }).sort((a, b) => this.roomOrder(a.room) - this.roomOrder(b.room))
      }))
    },

    notices() {
      const out = {}
      sameRoomPairs(this.plan).forEach(({ own, other }) => {
        const name = this.supName(own.g.supId)
        if (toMin(own.time) < toMin(other.time) + this.durOf(other) && toMin(other.time) < toMin(own.time) + this.durOf(own)) return
        ;(out[own.id] ||= []).push(`المشرف ${name} يناقش شعبة ${other.g.section} في نفس القاعة ${own.room} بوقت آخر`)
      })
      return out
    },

    examinerAll() {
      return [...this.supList.map((s) => ({ id: s.id, name: s.name, group: 'supervisor' })), ...this.examinerExtras]
    },

    pickedSet() {
      return new Set(this.examinerPicks)
    },

    examinerOptions() {
      return [
        { label: 'المشرفون', items: this.supList.map((s) => ({ id: s.id, name: s.name })) },
        { label: 'لجنة الإشراف', items: this.examinerExtras.filter((e) => e.group === 'committee') },
        { label: 'مناقشون خارجيون', items: this.examinerExtras.filter((e) => e.group === 'external') }
      ].filter((g) => g.items.length)
    },

    nameById() {
      const m = new Map()
      this.supList.forEach((s) => m.set(s.id, s.name))
      this.examinerExtras.forEach((e) => m.set(e.id, e.name))
      return m
    },

    idByName() {
      const m = new Map()
      this.supList.forEach((s) => m.set(s.name, s.id))
      this.examinerExtras.forEach((e) => m.set(e.name, e.id))
      return m
    },

    visiblePlan() {
      return this.plan.filter((r) => (!this.day || r.date === this.day) && (!this.roomFilter || r.room === this.roomFilter) && (!this.deptFilter || r.g.dept === this.deptFilter) && (!this.onlyConflicts || this.conflicts[r.id]))
    },

    kpis() {
      const done = this.plan.filter((r) => r.time && r.room).length
      return [
        { label: 'مناقشة', value: this.plan.length },
        { label: 'مجدولة', value: done, tone: 'is-good' },
        { label: 'بلا موعد', value: this.plan.length - done, tone: this.plan.length - done ? 'is-bad' : '' },
        { label: 'فيها تعارض', value: this.conflictCount, tone: this.conflictCount ? 'is-warn' : '' },
        { label: 'قاعة مستخدمة', value: this.allRooms.length }
      ]
    },

    supStats() {
      if (!this.supSel) return { groups: 0, examining: 0 }
      const id = this.supSel.id
      return {
        groups: this.groups.filter((g) => g.supId === id).length,
        examining: this.plan.filter((r) => r.examiners.includes(id)).length
      }
    },

    breakRange() {
      const a = toMin(this.s.breakFrom)
      const b = toMin(this.s.breakTo)
      return this.s.breakOn && this.s.breakFrom && this.s.breakTo && b > a ? [a, b] : null
    },

    capacity() {
      const used = Object.keys(REGIONS).filter((k) => this.s.rooms[k].length || this.regionCount(k)).map(this.windowOf).filter(([a, b]) => b > a)
      const from = Math.min(...used.map(([a]) => a))
      const to = Math.max(...used.map(([, b]) => b))
      const br = this.breakRange
      const minutes = used.length ? to - from - (br ? Math.max(0, Math.min(to, br[1]) - Math.max(from, br[0])) : 0) : 0
      const bySups = Math.floor(this.supList.length / 3)
      const parallel = Math.min(this.roomTotal, bySups)
      const rows = this.plan.length ? this.plan : this.groups.map((g) => ({ g, gender: groupGender(g) }))
      return this.dayKeys.map(({ key, label }) => {
        const mine = rows.filter((r) => this.dayKeyOf(r) === key)
        const need = mine.reduce((n, r) => n + this.durOf(r), 0)
        const have = Math.max(0, minutes) * parallel
        return { key, label, date: this.s.days[key], groups: mine.length, need, have, ok: need <= have }
      }).filter((c) => c.groups > 0)
    },

    issueSummary() {
      const all = Object.values(this.conflicts).flat()
      const n = (re) => all.filter((m) => re.test(m)).length
      return [
        { label: 'بلا موعد أو قاعة', count: n(/لم يُحدَّد/) },
        { label: 'تعارض مشرف أو مناقش', count: n(/مرتبط بمناقشة|في نفس وقت مناقشة مجموعته|لديه مناقشة مجموعته|المشرف لا يناقش|نفس الشخص|يلزم مناقشان/) },
        { label: 'قاعة محجوزة', count: n(/محجوزة/) },
        { label: 'يوم غير مطابق', count: n(/يجب أن يكون يوم/) },
        { label: 'خارج ساعات المكان أو القاعة', count: n(/خارج ساعات/) },
        { label: 'داخل الاستراحة', count: n(/الاستراحة/) }
      ].filter((x) => x.count)
    },

    gridDay() {
      return this.day || this.s.days[this.dayKeys[0].key]
    },
    gridRows() {
      return this.plan.filter((r) => r.date === this.gridDay && (!this.deptFilter || r.g.dept === this.deptFilter))
    },
    gridRooms() {
      const used = this.gridRows.map((r) => r.room).filter(Boolean)
      const regions = new Set(this.gridRows.map((r) => r.region))
      const configured = [...regions].flatMap((k) => this.roomsOf(k))
      return [...new Set([...configured, ...used])]
    },
    gridTimes() {
      return [...new Set(this.gridRows.map((r) => r.time).filter(Boolean))].sort()
    },
    unscheduled() {
      return this.gridRows.filter((r) => !r.time || !r.room)
    },

    printableRooms() {
      return [...new Set(this.plan.filter((r) => r.time && r.room && (!this.roomPrint.day || r.date === this.roomPrint.day)).map((r) => r.room))].sort()
    },

    conflicts() {
      const out = {}
      const add = (r, msg) => (out[r.id] = [...(out[r.id] || []), msg])
      const overlap = (x, y) => x.date === y.date && toMin(x.time) < toMin(y.time) + this.durOf(y) && toMin(y.time) < toMin(x.time) + this.durOf(x)
      const people = new Map()
      const rooms = new Map()
      this.plan.forEach((r) => {
        if (!r.date || !r.time || !r.room) return add(r, 'لم يُحدَّد له موعد أو قاعة')
        const [a, b] = r.examiners
        if (!a || !b) add(r, 'يلزم مناقشان')
        if (a && a === b) add(r, 'المناقشان نفس الشخص')
        if (r.examiners.includes(r.g.supId)) add(r, 'المشرف لا يناقش مجموعته')
        const expected = this.dayOf(r)
        if (r.date !== expected) add(r, `موعد ${this.dayLabelOf(r)} يجب أن يكون يوم ${expected}`)
        const [ws, we] = this.windowOf(r.region)
        if (toMin(r.time) < ws || toMin(r.time) + this.durOf(r) > we) add(r, `خارج ساعات ${REGIONS[r.region]} (${fromMin(ws)}–${fromMin(we)})`)
        if (r.room && this.roomHoursOk(r.room) && !this.roomFits(r.room, r.region, toMin(r.time), toMin(r.time) + this.durOf(r))) {
          add(r, `خارج ساعات القاعة ${r.room} (${this.roomHoursLabel(r.room, r.region)})`)
        }
        const br = this.breakRange
        if (br && toMin(r.time) < br[1] && br[0] < toMin(r.time) + this.durOf(r)) add(r, `يتداخل مع الاستراحة (${fromMin(br[0])}–${fromMin(br[1])})`)
        ;[a, b].filter(Boolean).forEach((pid) => {
          const list = people.get(pid) || []
          list.forEach((o) => {
            if (overlap(o, r)) {
              add(r, `${this.supName(pid)} مرتبط بمناقشة أخرى بنفس الوقت (شعبة ${o.g.section})`)
              add(o, `${this.supName(pid)} مرتبط بمناقشة أخرى بنفس الوقت (شعبة ${r.g.section})`)
            }
          })
          people.set(pid, [...list, r])
        })
        this.plan.forEach((o) => {
          if (o === r || !o.time || !o.examiners.includes(r.g.supId) || !overlap(o, r)) return
          add(r, `المشرف ${this.supName(r.g.supId)} يناقش شعبة ${o.g.section} في نفس وقت مناقشة مجموعته`)
          add(o, `${this.supName(r.g.supId)} لديه مناقشة مجموعته (شعبة ${r.g.section}) في نفس الوقت`)
        })
        this.takenSlots.forEach((o) => {
          if (o.date !== r.date || !overlaps(o.start, o.end, toMin(r.time), toMin(r.time) + this.durOf(r))) return
          if (o.room === r.room) add(r, `القاعة ${r.room} محجوزة لتخصص آخر`)
          r.examiners.filter((id) => id && (o.examiners.includes(id) || o.supId === id)).forEach((id) => add(r, `${this.supName(id)} مرتبط بمناقشة أخرى في تخصص آخر بنفس الوقت`))
          if (o.examiners.includes(r.g.supId)) add(r, `المشرف ${this.supName(r.g.supId)} يناقش مجموعة من تخصص آخر في نفس وقت مناقشة مجموعته`)
        })
        const list = rooms.get(`${r.date}|${r.room}`) || []
        list.forEach((o) => {
          if (overlap(o, r)) {
            add(r, `القاعة ${r.room} محجوزة لشعبة ${o.g.section}`)
            add(o, `القاعة ${r.room} محجوزة لشعبة ${r.g.section}`)
          }
        })
        rooms.set(`${r.date}|${r.room}`, [...list, r])
      })
      Object.keys(out).forEach((k) => (out[k] = [...new Set(out[k])]))
      return out
    },

    conflictCount() {
      return Object.keys(this.conflicts).length
    },

    conflictList() {
      return this.plan.flatMap((r) => (this.conflicts[r.id] || []).map((msg) => ({ section: r.g.section, msg })))
    },

    supSchedule() {
      if (!this.published) return []
      const id = this.supView
      return this.published.rows
        .filter((r) => r.examiners.includes(id) && (!this.supRoom || r.room === this.supRoom))
        .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
    },
    supRooms() {
      if (!this.published) return []
      const id = this.supView
      return [...new Set(this.published.rows.filter((r) => r.examiners.includes(id)).map((r) => r.room).filter(Boolean))].sort()
    }
  },

  async created() {
    try {
      this.groups = (await loadGroups()).filter((g) => g.projectId)
    } catch (err) {
      this.$toast?.error(`تعذّر تحميل المجموعات: ${err.normalized?.message || err.message}`)
    }
    const [departments, occupied] = reportRejected('تعذّر تحميل بيانات الجدولة', await Promise.allSettled([api.get('/departments'), api.get('/discussions/occupied')]))
    this.departments = (departments.value?.data?.data || departments.value?.data || []).map((d) => d.name)
    this.occupied = occupied.value?.data || []
    this.supList = await loadSupervisors(this.groups)
    this.supView = this.supList[0]?.id ?? null
    this.ensureDayDefaults()
    this.examinerPicks = this.supList.map((s) => s.id)
    await this.loadExaminerPool()
    try {
      this.fromDiscussions(await loadDiscussions())
    } catch (err) {
      this.$toast?.error(`تعذّر تحميل المواعيد المحفوظة: ${err.normalized?.message || err.message}`)
    }
    this.loading = false
  },

  watch: {
    settingsOpen(open) {
      try { localStorage.setItem('dp-settings-open', open ? '1' : '0') } catch { return }
    },
    genDept() {
      this.ensureDayDefaults()
    }
  },

  methods: {
    toMin,
    fromMin,

    freeSlots(row) {
      const date = this.dayOf(row)
      const dur = this.durOf(row)
      const picked = row.examiners.filter(Boolean)
      const others = [
        ...this.plan.filter((o) => o !== row && o.date === date && o.time).map((o) => ({ room: o.room, start: toMin(o.time), end: toMin(o.time) + this.durOf(o), supId: o.g.supId, examiners: o.examiners })),
        ...this.takenSlots.filter((o) => o.date === date)
      ]
      const linked = (o) => picked.some((id) => o.examiners.includes(id) || o.supId === id) || o.examiners.includes(row.g.supId)
      const out = []
      for (const room of this.roomsOf(row.region)) {
        const shared = others.some((o) => o.room === room && linked(o))
        for (const start of this.startsFor(row.region, dur)) {
          const end = start + dur
          if (!this.roomFits(room, row.region, start, end)) continue
          if (others.some((o) => overlaps(start, end, o.start, o.end) && (o.room === room || linked(o)))) continue
          out.push({ time: fromMin(start), room, date, shared })
        }
      }
      return out.sort((a, b) => a.shared - b.shared).slice(0, 6)
    },

    applySlot(row, o) {
      Object.assign(row, { date: o.date, time: o.time, room: o.room })
      this.$toast?.success(`نُقلت مناقشة ${row.g.section} إلى ${o.room} الساعة ${o.time}`)
    },

    editDetail() {
      const id = this.detail.id
      Object.assign(this, { detail: null, view: 'list', day: '', roomFilter: '', onlyConflicts: false })
      this.$nextTick(() => document.querySelector(`[data-row="${id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
    },

    supName(id) {
      return this.nameById.get(id) || '—'
    },

    async loadExaminerPool() {
      try {
        const pool = await useExaminersStore().fetchExaminerPool()
        this.examinerExtras = [
          ...(pool.committee || []).map((c) => ({ id: c.user_id, name: c.name, group: 'committee' })),
          ...(pool.externals || []).map((e) => ({ id: EXTERNAL_BASE + e.examiner_id, name: e.name, group: 'external' }))
        ]
      } catch (err) {
        this.$toast?.error(`تعذّر تحميل اللجنة والمناقشين الخارجيين: ${err.normalized?.message || err.message}`)
      }
    },

    async addExaminer() {
      const name = this.addEx.name.trim()
      if (!name) return
      this.addEx.saving = true
      try {
        const title = this.addEx.title.trim()
        const ex = await useExaminersStore().createExaminer({ name, title: title || null, whatsapp: this.addEx.whatsapp.trim() || null })
        const display = (ex.title ? `${ex.title} ` : '') + ex.name
        this.examinerExtras = [...this.examinerExtras, { id: EXTERNAL_BASE + ex.id, name: display, group: 'external' }]
        this.$toast?.success(`أُضيف المناقش ${display}`)
        this.addEx = { open: false, name: '', title: '', whatsapp: '', saving: false }
      } catch (err) {
        this.$toast?.error(`لم يُضف المناقش: ${err.normalized?.message || err.message}`)
        this.addEx.saving = false
      }
    },

    openSup(id) {
      this.supSel = this.supList.find((x) => x.id === id) || null
    },

    roomsOf(region) {
      return this.s.rooms[region] || []
    },

    dayKeyOf(row) {
      return `${row.gender}-s${row.g.specId ?? 'none'}`
    },

    dayOf(row) {
      return this.s.days[this.dayKeyOf(row)]
    },

    dayLabelOf(row) {
      return this.dayKeys.find((d) => d.key === this.dayKeyOf(row))?.label || ''
    },

    hoursLabel(min) {
      const m = Math.max(0, Math.round(min))
      const h = Math.floor(m / 60)
      const r = m % 60
      if (h && r) return `${h} س ${r} د`
      if (h) return `${h} س`
      return `${r} د`
    },

    ensureDayDefaults() {
      const addDays = (iso, n) => {
        const [y, m, d] = iso.split('-').map(Number)
        return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
      }
      let last = Object.values(this.s.days).filter(Boolean).sort().pop() || '2027-01-23'
      this.dayKeys.forEach((d) => {
        if (!this.s.days[d.key]) {
          last = addDays(last, 1)
          this.s.days[d.key] = last
        }
      })
    },

    durOf(row) {
      if (row && Number(row.duration) > 0) return Number(row.duration)
      return Math.max(5, Number(this.s.durations[row.g.degree]) || 30)
    },

    windowOf(region) {
      const w = this.s.windows[region] || {}
      return [toMin(w.start), toMin(w.end)]
    },

    roomHoursOk(room) {
      const h = this.s.roomHours[room]
      return !!h?.start && !!h?.end && toMin(h.start) < toMin(h.end)
    },

    roomWindow(room, region) {
      const [ws, we] = this.windowOf(region)
      if (!this.roomHoursOk(room)) return [ws, we]
      const h = this.s.roomHours[room]
      return [Math.max(ws, toMin(h.start)), Math.min(we, toMin(h.end))]
    },

    roomFits(room, region, a, b) {
      const [rs, re] = this.roomWindow(room, region)
      return a >= rs && b <= re
    },

    roomHoursLabel(room, region) {
      const [a, b] = this.roomWindow(room, region)
      return `${fromMin(a)}–${fromMin(b)}`
    },

    regionCount(region) {
      return (this.plan.length ? this.plan.filter((r) => r.region === region) : this.groups.filter((g) => groupRegion(g) === region)).length
    },

    addRoom(region) {
      const names = String(this.roomDraft[region] || '').split(/[،,]/).map((x) => x.trim()).filter(Boolean)
      if (names.length) this.s.rooms[region] = [...new Set([...this.s.rooms[region], ...names])]
      names.forEach((n) => { if (!this.s.roomHours[n]) this.s.roomHours[n] = { ...this.s.windows[region] } })
      this.roomDraft[region] = ''
    },

    removeRoom(region, room) {
      this.s.rooms[region] = this.s.rooms[region].filter((x) => x !== room)
    },

    isBusy(pid, row) {
      if (!row.date || !row.time) return false
      const a = toMin(row.time)
      return this.plan.some((o) => o !== row && o.date === row.date && o.time && (o.examiners.includes(pid) || o.g.supId === pid) && a < toMin(o.time) + this.durOf(o) && toMin(o.time) < a + this.durOf(row))
    },

    cell(time, room) {
      return this.gridRows.filter((r) => r.time === time && r.room === room)
    },

    roomCount(room) {
      return this.plan.filter((r) => r.room === room && r.time && (!this.roomPrint.day || r.date === this.roomPrint.day)).length
    },

    openRoomPrint() {
      this.roomPrint.day = this.day
      this.roomPrint.open = true
      this.$nextTick(() => (this.roomPrint.rooms = [...this.printableRooms]))
    },

    startsFor(region, dur) {
      const [from, end] = this.windowOf(region)
      const [bFrom, bTo] = this.breakRange || [0, 0]
      const out = []
      let t = from
      while (t + dur <= end) {
        if (bTo > bFrom && t < bTo && t + dur > bFrom) {
          t = bTo
          continue
        }
        out.push(t)
        t += dur
      }
      return out
    },

    generate() {
      if (this.badWindows.length) return this.$toast?.error(`ساعات المكان إلزامية — حدّدها لـ ${this.badWindows.map((k) => REGIONS[k]).join('، ')}`)
      this.ensureDayDefaults()
      const picked = this.examinerAll.filter((e) => this.pickedSet.has(e.id))
      if (picked.length < 2) return this.$toast?.error('اختر مناقشَين على الأقل من قائمة «من يناقش؟»')
      const scope = this.genDept
      const inScope = (g) => !scope || g.dept === scope
      if (!this.groups.some(inScope)) return this.$toast?.error('لا مجموعات في القسم المختار')
      if (!this.roomTotal) return this.$toast?.error('أضف قاعة واحدة على الأقل في أحد الأماكن قبل التوليد')
      const scopeSups = [...new Set(this.groups.filter(inScope).map((g) => g.supId))]
      if (scopeSups.some((sid) => picked.filter((x) => x.id !== sid).length < 2)) {
        return this.$toast?.error('عدد المناقشين المحدَّدين لا يكفي — يلزم مناقشان لكل مجموعة غير مشرفها. أضف مناقشًا آخر من «من يناقش؟»')
      }

      const withRooms = Object.keys(REGIONS).filter((k) => this.roomsOf(k).length)
      const kept = this.plan.filter((r) => !inScope(r.g))
      const regionLoad = Object.fromEntries(withRooms.map((k) => [k, kept.filter((r) => r.region === k).length]))
      let reassigned = 0
      const bySection = (a, b) => (a.dept || '').localeCompare(b.dept || '', 'ar') || (a.spec || '').localeCompare(b.spec || '', 'ar') || a.section.localeCompare(b.section, 'en', { numeric: true })
      const newRows = this.groups.filter(inScope).sort(bySection).map((g) => {
        const prev = this.plan.find((p) => p.id === g.id)
        let region = prev?.region || groupRegion(g)
        if (!this.roomsOf(region).length) {
          region = withRooms.reduce((best, k) => (regionLoad[k] < regionLoad[best] ? k : best), withRooms[0])
          reassigned += 1
        }
        regionLoad[region] += 1
        const row = { id: g.id, g, gender: prev?.gender || groupGender(g), region, time: '', room: '', examiners: [null, null], note: prev?.note || '', discussionId: prev?.discussionId ?? null }
        row.date = this.dayOf(row)
        return row
      })

      const { placed, extended } = buildSchedule({
        rows: newRows.map((r) => ({ id: r.id, date: r.date, region: r.region, supId: r.g.supId, duration: this.durOf(r) })),
        examiners: picked.map((x) => x.id),
        roomsOf: this.roomsOf,
        roomWindow: this.roomWindow,
        breakRange: this.breakRange,
        taken: [
          ...this.takenSlots,
          ...kept.filter((r) => r.time && r.room).map((r) => ({ date: r.date, room: r.room, start: toMin(r.time), end: toMin(r.time) + this.durOf(r), supId: r.g.supId, examiners: r.examiners.filter(Boolean) }))
        ]
      })
      newRows.forEach((r) => {
        const slot = placed.get(r.id)
        if (slot) Object.assign(r, { time: fromMin(slot.start), room: slot.room, examiners: slot.examiners })
      })

      this.plan = [...kept, ...newRows].sort((a, b) => bySection(a.g, b.g))
      this.adoptWindows(this.plan)
      this.deptFilter = scope
      this.published = null
      this.settingsOpen = false
      this.$nextTick(() => document.getElementById('dp-table')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
      const left = newRows.filter((r) => !r.time)
      const moved = reassigned ? ` ونُقلت ${reassigned} مجموعة إلى مكان فيه قاعات` : ''
      const longer = Object.keys(extended).length ? `. مُدِّدت ساعات ${Object.keys(extended).map((k) => REGIONS[k]).join('، ')} لأن القاعات لا تتسع للجميع` : ''
      if (left.length) {
        this.$toast?.error(`بقيت ${left.length} مجموعة بلا موعد حتى بعد تمديد الساعات (${left.slice(0, 5).map((r) => r.g.section).join('، ')}). أضف قاعة أو مناقشين أو وزّع التخصصات على أيام أكثر`)
      } else {
        this.$toast?.success(`جُدولت ${newRows.length} مناقشة بلا تعارضات${moved}${longer}`)
      }
    },

    roomOrder(room) {
      const index = Object.values(this.s.rooms).flat().indexOf(room)
      return index < 0 ? Infinity : index
    },

    showRoom(date, room) {
      Object.assign(this, { view: 'list', day: date, roomFilter: room, deptFilter: '', onlyConflicts: false })
    },

    toggleAllExaminers() {
      const all = this.examinerAll.map((e) => e.id)
      this.examinerPicks = this.examinerPicks.length >= all.length ? [] : all
    },

    pdfRows() {
      return this.plan.filter((r) => r.time).map((r) => ({
        section: r.g.section,
        sup: this.supName(r.g.supId),
        members: r.g.members,
        date: r.date,
        start: r.time,
        time: `${h12(toMin(r.time))} – ${h12(toMin(r.time) + this.durOf(r))} ${toMin(r.time) + this.durOf(r) >= 720 ? 'م' : 'ص'}`,
        room: r.room,
        city: CITY[r.region],
        examiners: r.examiners.filter(Boolean).map(this.supName),
        note: r.note,
        degree: r.g.degree,
        spec: r.g.spec
      }))
    },

    async printPlan() {
      this.busy = true
      try {
        await exportPlanPdf(this.pdfRows())
      } finally {
        this.busy = false
      }
    },

    downloadWord() {
      exportDiscussionsDoc(this.pdfRows())
    },

    wordRooms() {
      const { day, rooms } = this.roomPrint
      exportDiscussionsDoc(this.pdfRows().filter((r) => rooms.includes(r.room) && (!day || r.date === day)), { byRoom: true })
      this.roomPrint.open = false
    },

    async printRooms() {
      const { day, rooms } = this.roomPrint
      this.busy = true
      try {
        await exportRoomsPdf(this.pdfRows().filter((r) => rooms.includes(r.room) && (!day || r.date === day)))
        this.roomPrint.open = false
      } finally {
        this.busy = false
      }
    },

    async downloadExcel() {
      this.busy = true
      try {
        await exportStyledExcel({
          fileName: 'جدول-المناقشات.xlsx',
          sheetTitle: 'جدول المناقشات',
          columns: [
            { key: 'section', label: 'الشعبة', width: 12 },
            { key: 'sup', label: 'المشرف', width: 24 },
            { key: 'date', label: 'التاريخ', width: 14 },
            { key: 'time', label: 'الوقت', width: 10 },
            { key: 'room', label: 'القاعة', width: 10 },
            { key: 'ex1', label: 'المناقش الأول', width: 24 },
            { key: 'ex2', label: 'المناقش الثاني', width: 24 },
            { key: 'note', label: 'ملاحظات', width: 24 }
          ],
          rowGroups: this.plan.map((r) => [{
            section: r.g.section, sup: this.supName(r.g.supId), date: r.date, time: r.time, room: r.room,
            ex1: this.supName(r.examiners[0]), ex2: this.supName(r.examiners[1]), note: r.note
          }])
        })
      } finally {
        this.busy = false
      }
    },

    async reupload(ev) {
      const file = ev.target.files[0]
      ev.target.value = ''
      if (!file) return
      const problem = await fileProblem(file, ['xlsx'], 5)
      if (problem) return this.$toast?.error(problem)
      try {
        const { default: ExcelJS } = await import('exceljs')
        const wb = new ExcelJS.Workbook()
        await wb.xlsx.load(await file.arrayBuffer())
        const ws = wb.worksheets[0]
        const col = {}
        ws.getRow(1).eachCell((c, i) => (col[String(c.value).trim()] = i))
        const text = (row, label) => {
          const v = row.getCell(col[label]).value
          if (v instanceof Date) return v.toISOString().slice(0, 10)
          return String(v?.text ?? v ?? '').trim()
        }
        const byName = (n) => this.idByName.get(n) ?? null
        let updated = 0
        ws.eachRow((row, i) => {
          if (i === 1) return
          const r = this.plan.find((p) => p.g.section === text(row, 'الشعبة'))
          if (!r) return
          Object.assign(r, {
            date: text(row, 'التاريخ') || r.date,
            time: text(row, 'الوقت').slice(0, 5) || r.time,
            room: text(row, 'القاعة') || r.room,
            examiners: [byName(text(row, 'المناقش الأول')), byName(text(row, 'المناقش الثاني'))],
            note: text(row, 'ملاحظات')
          })
          updated += 1
        })
        this.published = null
        this.$toast?.success(`حُدّث ${updated} موعدًا من الملف${this.conflictCount ? ` — ${this.conflictCount} تعارض يحتاج معالجة` : ''}`)
      } catch (err) {
        this.$toast?.error(`تعذّرت قراءة «${file.name}»: ${err.message}. ارفع الملف الذي نزّلته من زر Excel بعد تعديله`)
      }
    },

    async save(status) {
      const rows = this.plan.filter((r) => r.date && r.time && r.room)
      this.saving = true
      try {
        const { data } = await api.put('/discussions/schedule', {
          status,
          rows: rows.map((r) => ({
            project_id: r.g.projectId,
            place: r.room,
            discussion_date: r.date,
            discussion_time: r.time,
            duration: this.durOf(r),
            committee: [r.examiners.filter(Boolean).map(this.supName).join('، '), r.note].filter(Boolean).join(' | ') || '—'
          }))
        }, { timeout: 120000 })
        const saved = Object.fromEntries(data.map((d) => [d.project_id, d]))
        rows.forEach((r) => Object.assign(r, { discussionId: saved[r.g.projectId]?.id, status }))
        return rows.length
      } catch (err) {
        this.$toast?.error(`لم يُحفظ الجدول: ${err.normalized?.message}`)
        return 0
      } finally {
        this.saving = false
      }
    },

    async saveDraft() {
      const count = await this.save('pending')
      const left = this.plan.length - count
      if (count) this.$toast?.success(`حُفظ ${count} موعدًا كمسودة${left ? `، و${left} بلا موعد لم تُحفظ` : ''}`)
    },

    async publish() {
      if (this.conflictCount) return
      const count = await this.save('confirmed')
      if (!count) return
      this.snapshot()
      this.$toast?.success(`نُشر ${count} موعدًا، ووصل الإشعار للطلاب والمشرفين والمناقشين`)
    },

    snapshot(onlyConfirmed = false) {
      this.published = {
        at: new Date().toLocaleString('ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' }),
        rows: this.plan.filter((r) => !onlyConfirmed || r.status === 'confirmed').map((r) => ({ id: r.id, section: r.g.section, supId: r.g.supId, date: r.date, time: r.time, room: r.room, examiners: [...r.examiners] }))
      }
    },

    adoptDays(rows) {
      const mode = (list) => Object.entries(list.reduce((m, d) => ({ ...m, [d]: (m[d] || 0) + 1 }), {})).sort((x, y) => y[1] - x[1])[0]?.[0]
      this.dayKeys.forEach((d) => {
        const date = mode(rows.filter((r) => this.dayKeyOf(r) === d.key && r.date).map((r) => r.date))
        if (date) this.s.days[d.key] = date
      })
    },

    adoptWindows(rows) {
      const regionBounds = {}
      const roomBounds = {}
      rows.forEach((r) => {
        if (!r.time || !r.room) return
        const a = toMin(r.time)
        const b = a + this.durOf(r)
        ;(regionBounds[r.region] ||= { min: Infinity, max: -Infinity })
        regionBounds[r.region].min = Math.min(regionBounds[r.region].min, a)
        regionBounds[r.region].max = Math.max(regionBounds[r.region].max, b)
        ;(roomBounds[r.room] ||= { min: Infinity, max: -Infinity })
        roomBounds[r.room].min = Math.min(roomBounds[r.room].min, a)
        roomBounds[r.room].max = Math.max(roomBounds[r.room].max, b)
      })
      Object.entries(regionBounds).forEach(([region, bnd]) => {
        const w = this.s.windows[region]
        if (!w) return
        if (!w.start || toMin(w.start) > bnd.min) w.start = fromMin(bnd.min)
        if (!w.end || toMin(w.end) < bnd.max) w.end = fromMin(bnd.max)
      })
      Object.entries(roomBounds).forEach(([room, bnd]) => {
        const h = this.s.roomHours[room]
        if (!h) return
        if (toMin(h.start) > bnd.min) h.start = fromMin(bnd.min)
        if (toMin(h.end) < bnd.max) h.end = fromMin(bnd.max)
      })
    },

    fromDiscussions(list) {
      const byProject = Object.fromEntries(list.map((d) => [d.project_id, d]))
      const byName = (n) => this.idByName.get(n) ?? null
      const rows = this.groups.filter((g) => byProject[g.projectId]).map((g) => {
        const d = byProject[g.projectId]
        const [who, ...rest] = String(d.committee || '').split(' | ')
        const names = who.split(/[،,]/).map((s) => s.trim()).filter(Boolean)
        const ids = names.map(byName)
        return {
          id: g.id, g, gender: groupGender(g), region: groupRegion(g),
          date: String(d.discussion_date || '').slice(0, 10),
          time: String(d.discussion_time || '').slice(0, 5),
          duration: Number(d.duration) || null,
          room: d.place,
          examiners: [ids.find(Boolean) ?? null, ids.filter(Boolean)[1] ?? null],
          note: [...names.filter((n, i) => !ids[i]), ...rest].join('، '),
          discussionId: d.id,
          status: d.status
        }
      })
      if (!rows.length) return
      this.adoptDays(rows)
      this.adoptWindows(rows)
      this.plan = rows
      if (rows.some((r) => r.status === 'confirmed')) this.snapshot(true)
    }
  }
}
</script>

<style scoped>
.dp-usage { display: grid; gap: 8px; margin-bottom: 16px; }
.dp-usage-day { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.dp-usage-day > b { min-width: 92px; font-size: 13px; color: var(--color-text-700); }
.dp-usage-room { position: relative; overflow: hidden; padding: 6px 12px 9px; border-radius: 4px; font-size: 12.5px; color: var(--color-text-700); background: var(--color-surface); box-shadow: inset 0 0 0 1px var(--color-border); transition: box-shadow .2s ease; }
.dp-usage-room:hover { box-shadow: inset 0 0 0 1px var(--ucas-blue); }
.dp-usage-room i { position: absolute; inset-block-end: 0; inset-inline-start: 0; height: 3px; background: var(--ucas-blue); }
.dp-depts { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
.dp-depts button { display: inline-flex; align-items: center; gap: 8px; height: 40px; padding-inline: 14px; border-radius: 4px; font-size: 13.5px; font-weight: 700; color: var(--color-text-700); background: var(--color-surface); box-shadow: inset 0 0 0 1px var(--color-border); transition: background-color .2s ease, box-shadow .2s ease; }
.dp-depts button.is-active { color: var(--ucas-blue); background: color-mix(in srgb, var(--ucas-blue) 7%, var(--color-surface)); box-shadow: inset -3px 0 0 var(--ucas-blue), inset 0 0 0 1px color-mix(in srgb, var(--ucas-blue) 35%, transparent); }
.dp-depts button:disabled { cursor: not-allowed; color: var(--color-text-400); background: var(--color-bg); }
.dp-depts span { font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; color: var(--color-text-600); }
.dp-depts button:disabled span { color: inherit; }
.dp-table tr.dp-why.is-notice td { color: var(--color-text-600); }
</style>
