import api from '@/services/api'

export const REVIEW = {
  pending_supervisor: { label: 'بانتظار موافقة المشرف', short: 'بانتظار المشرف', tone: 'is-pending' },
  pending_committee: { label: 'بانتظار اعتماد لجنة الإشراف', short: 'بانتظار اللجنة', tone: 'is-pending' },
  approved: { label: 'معتمد', short: 'معتمد', tone: 'is-approved' },
  rejected: { label: 'مرفوض — يحتاج إعادة رفع', short: 'مرفوض', tone: 'is-rejected' },
  none: { label: 'لم يُرفع التقرير النهائي', short: 'لم يُرفع التقرير', tone: '' }
}

export const rejectedBy = (r) => r?.rejected_by || (r?.committee_reviewed_at ? 'لجنة الإشراف' : 'المشرف')

export const latestReport = (project) => [...(project?.final_reports || [])].sort((a, b) => b.id - a.id)[0] || null

export async function reviewReport(id, approve, note = null) {
  const { data } = await api.post(`/final-reports/${id}/review`, { decision: approve ? 'approve' : 'reject', note })
  return data.data || data
}

export async function openReportInNewTab(id) {
  const w = window.open('', '_blank')
  try {
    const { data } = await api.get(`/final-reports/${id}/download-link`)
    if (w) { w.opener = null; w.location.href = data.url } else window.open(data.url, '_blank', 'noopener')
  } catch {
    w?.close()
    throw new Error('تعذّر فتح التقرير')
  }
}
