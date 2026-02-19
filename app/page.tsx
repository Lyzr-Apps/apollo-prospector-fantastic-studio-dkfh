'use client'

import { useState, useCallback, useMemo } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import {
  HiSearch,
  HiOfficeBuilding,
  HiUsers,
  HiExternalLink,
  HiArrowLeft,
  HiClipboardCopy,
  HiPhone,
  HiGlobe,
  HiLocationMarker,
  HiCalendar,
  HiBriefcase,
  HiChevronDown,
} from 'react-icons/hi'

// ── Interfaces ──────────────────────────────────────────────────────
interface Company {
  name: string
  domain: string
  industry: string
  employee_count: string
  description: string
  location: string
  founded_year: string
}

interface Prospect {
  name: string
  job_title: string
  email: string
  linkedin_url: string
  phone: string
  department: string
}

// ── Agent IDs ───────────────────────────────────────────────────────
const ICP_AGENT_ID = '6996c9bcfee7859ce82fcdcc'
const PROSPECT_AGENT_ID = '6996c9bd7494ecec4107669a'

// ── Sample Data ─────────────────────────────────────────────────────
const SAMPLE_COMPANIES: Company[] = [
  { name: 'TechNova Inc.', domain: 'technova.io', industry: 'SaaS / Cloud Computing', employee_count: '150', description: 'TechNova delivers cloud-native analytics platforms for mid-market B2B companies, specializing in real-time data pipelines and dashboards.', location: 'San Francisco, CA', founded_year: '2018' },
  { name: 'GreenLeaf Solutions', domain: 'greenleafsolutions.com', industry: 'CleanTech / Sustainability', employee_count: '85', description: 'GreenLeaf provides carbon-footprint tracking and ESG reporting tools for enterprises transitioning to sustainable operations.', location: 'Austin, TX', founded_year: '2020' },
  { name: 'DataForge Labs', domain: 'dataforgelabs.com', industry: 'Data Infrastructure', employee_count: '220', description: 'DataForge builds enterprise-grade data lakes and ETL pipelines, helping companies unify disparate data sources into actionable insights.', location: 'New York, NY', founded_year: '2016' },
  { name: 'Pinpoint Health', domain: 'pinpointhealth.ai', industry: 'HealthTech / AI', employee_count: '60', description: 'Pinpoint Health uses machine learning to predict patient outcomes and optimize clinical workflows in hospital settings.', location: 'Boston, MA', founded_year: '2021' },
  { name: 'Velox Logistics', domain: 'veloxlogistics.com', industry: 'Supply Chain / Logistics', employee_count: '340', description: 'Velox offers end-to-end supply chain visibility platforms enabling real-time tracking, demand forecasting, and route optimization.', location: 'Chicago, IL', founded_year: '2014' },
]

const SAMPLE_PROSPECTS: Prospect[] = [
  { name: 'Sarah Chen', job_title: 'Chief Technology Officer', email: 'sarah.chen@technova.io', linkedin_url: 'https://linkedin.com/in/sarahchen', phone: '+1 (415) 555-0142', department: 'Engineering' },
  { name: 'Marcus Rivera', job_title: 'VP of Engineering', email: 'marcus.r@technova.io', linkedin_url: 'https://linkedin.com/in/marcusrivera', phone: '+1 (415) 555-0198', department: 'Engineering' },
  { name: 'Priya Sharma', job_title: 'Head of Product', email: 'priya.sharma@technova.io', linkedin_url: 'https://linkedin.com/in/priyasharma', phone: '+1 (415) 555-0267', department: 'Product' },
  { name: 'James O\'Connor', job_title: 'Director of Engineering', email: 'james.oconnor@technova.io', linkedin_url: 'https://linkedin.com/in/jamesoconnor', phone: '+1 (415) 555-0321', department: 'Engineering' },
  { name: 'Anika Patel', job_title: 'CEO & Co-Founder', email: 'anika@technova.io', linkedin_url: 'https://linkedin.com/in/anikapatel', phone: '+1 (415) 555-0100', department: 'Executive' },
]

// ── Data Extraction Helper ──────────────────────────────────────────
function extractAgentData(result: any): any {
  if (!result?.success || !result?.response) return null
  const rawResult = result.response.result
  if (!rawResult) return null
  if (typeof rawResult === 'object' && !Array.isArray(rawResult)) {
    return rawResult
  }
  if (typeof rawResult === 'string') {
    const parsed = parseLLMJson(rawResult)
    if (parsed && typeof parsed === 'object') return parsed
  }
  if (result.response.message) {
    const parsed = parseLLMJson(result.response.message)
    if (parsed && typeof parsed === 'object') return parsed
  }
  return rawResult
}

// ── Markdown Renderer ───────────────────────────────────────────────
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ── Skeleton Loaders ────────────────────────────────────────────────
function SkeletonCard() {
  return (
    <div className="rounded-[14px] p-5 backdrop-blur-[16px] bg-white/60 border border-white/20 shadow-md animate-pulse">
      <div className="h-5 bg-emerald-200/40 rounded w-2/3 mb-3" />
      <div className="flex gap-2 mb-3">
        <div className="h-5 bg-emerald-200/30 rounded-full w-20" />
        <div className="h-5 bg-emerald-200/30 rounded-full w-16" />
      </div>
      <div className="h-3 bg-emerald-200/25 rounded w-full mb-2" />
      <div className="h-3 bg-emerald-200/25 rounded w-4/5 mb-3" />
      <div className="flex gap-3">
        <div className="h-3 bg-emerald-200/20 rounded w-24" />
        <div className="h-3 bg-emerald-200/20 rounded w-16" />
      </div>
    </div>
  )
}

function SkeletonTableRow() {
  return (
    <tr className="animate-pulse">
      <td className="px-4 py-3"><div className="h-4 bg-emerald-200/30 rounded w-28" /></td>
      <td className="px-4 py-3"><div className="h-4 bg-emerald-200/30 rounded w-32" /></td>
      <td className="px-4 py-3"><div className="h-4 bg-emerald-200/30 rounded w-40" /></td>
      <td className="px-4 py-3"><div className="h-4 bg-emerald-200/30 rounded w-10" /></td>
      <td className="px-4 py-3"><div className="h-4 bg-emerald-200/30 rounded w-24" /></td>
      <td className="px-4 py-3"><div className="h-4 bg-emerald-200/30 rounded w-20" /></td>
    </tr>
  )
}

// ── Company Card ────────────────────────────────────────────────────
function CompanyCard({
  company,
  onSelect,
}: {
  company: Company
  onSelect: (c: Company) => void
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(company)}
      className="w-full text-left rounded-[14px] p-5 backdrop-blur-[16px] bg-white/75 border border-white/20 shadow-md transition-all duration-300 hover:shadow-xl hover:scale-[1.02] hover:border-emerald-300/40 group cursor-pointer"
    >
      <div className="flex items-start justify-between mb-2">
        <h3 className="font-semibold text-base text-foreground leading-tight">{company.name ?? 'Unnamed Company'}</h3>
        <span className="text-xs text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap ml-2 mt-0.5">Click to view prospects</span>
      </div>

      <div className="flex flex-wrap gap-2 mb-3">
        {company.industry && (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100/80 text-emerald-800">
            <HiBriefcase className="w-3 h-3" />
            {company.industry}
          </span>
        )}
        {company.employee_count && (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-teal-100/80 text-teal-800">
            <HiUsers className="w-3 h-3" />
            {company.employee_count} employees
          </span>
        )}
      </div>

      {company.description && (
        <p className="text-sm text-muted-foreground mb-3 line-clamp-2 leading-relaxed">
          {company.description}
        </p>
      )}

      {company.domain && (
        <div className="flex items-center gap-1.5 mb-1.5 text-xs text-emerald-700">
          <HiGlobe className="w-3.5 h-3.5 flex-shrink-0" />
          <span className="truncate">{company.domain}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        {company.location && (
          <span className="inline-flex items-center gap-1">
            <HiLocationMarker className="w-3.5 h-3.5" />
            {company.location}
          </span>
        )}
        {company.founded_year && (
          <span className="inline-flex items-center gap-1">
            <HiCalendar className="w-3.5 h-3.5" />
            Founded {company.founded_year}
          </span>
        )}
      </div>
    </button>
  )
}

// ── Agent Status Panel ──────────────────────────────────────────────
function AgentStatusPanel({ activeAgentId }: { activeAgentId: string | null }) {
  const [expanded, setExpanded] = useState(false)

  const agents = [
    { id: ICP_AGENT_ID, name: 'ICP Company Finder Agent', purpose: 'Searches for companies matching your Ideal Customer Profile criteria' },
    { id: PROSPECT_AGENT_ID, name: 'Prospect Finder Agent', purpose: 'Discovers contacts and decision-makers at target companies' },
  ]

  return (
    <div className="rounded-[14px] backdrop-blur-[16px] bg-white/60 border border-white/20 shadow-sm">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-foreground cursor-pointer"
      >
        <span className="flex items-center gap-2">
          <HiOfficeBuilding className="w-4 h-4 text-emerald-600" />
          AI Agents
        </span>
        <HiChevronDown className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`} />
      </button>
      {expanded && (
        <div className="px-4 pb-3 space-y-2 border-t border-border/40 pt-3">
          {agents.map((agent) => (
            <div key={agent.id} className="flex items-start gap-2.5">
              <span className={`mt-1 w-2 h-2 rounded-full flex-shrink-0 ${activeAgentId === agent.id ? 'bg-emerald-500 animate-pulse' : 'bg-gray-300'}`} />
              <div>
                <p className="text-xs font-medium text-foreground">{agent.name}</p>
                <p className="text-xs text-muted-foreground">{agent.purpose}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Main Page ───────────────────────────────────────────────────────
export default function Page() {
  // Tab & UI state
  const [activeTab, setActiveTab] = useState<'search' | 'prospects'>('search')
  const [showSample, setShowSample] = useState(false)

  // Search form
  const [industry, setIndustry] = useState('')
  const [minSize, setMinSize] = useState('')
  const [maxSize, setMaxSize] = useState('')
  const [keywords, setKeywords] = useState('')

  // Company results
  const [companies, setCompanies] = useState<Company[]>([])
  const [companySummary, setCompanySummary] = useState('')
  const [loadingCompanies, setLoadingCompanies] = useState(false)
  const [companyError, setCompanyError] = useState('')

  // Selected company & prospects
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null)
  const [prospects, setProspects] = useState<Prospect[]>([])
  const [prospectSummary, setProspectSummary] = useState('')
  const [jobTitleFilter, setJobTitleFilter] = useState('')
  const [loadingProspects, setLoadingProspects] = useState(false)
  const [prospectError, setProspectError] = useState('')

  // Clipboard
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null)

  // Active agent tracking
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Derived: display data
  const displayCompanies = useMemo(() => (showSample ? SAMPLE_COMPANIES : companies), [showSample, companies])
  const displayProspects = useMemo(() => (showSample ? SAMPLE_PROSPECTS : prospects), [showSample, prospects])
  const displayCompanySummary = useMemo(() => (showSample ? 'Found 5 companies matching your ICP criteria in the technology and sustainability sectors. These companies range from 60 to 340 employees, with a mix of growth-stage startups and established mid-market players.' : companySummary), [showSample, companySummary])
  const displayProspectSummary = useMemo(() => (showSample ? 'Identified 5 key decision-makers at TechNova Inc. across Engineering, Product, and Executive departments. Primary contacts include the CTO, VP Engineering, and CEO.' : prospectSummary), [showSample, prospectSummary])
  const displaySelectedCompany = useMemo(() => (showSample ? SAMPLE_COMPANIES[0] : selectedCompany), [showSample, selectedCompany])

  // Search criteria filled?
  const hasSearchCriteria = useMemo(() => {
    return industry.trim() !== '' || keywords.trim() !== '' || minSize.trim() !== '' || maxSize.trim() !== ''
  }, [industry, keywords, minSize, maxSize])

  // ── Handlers ────────────────────────────────────────────────────
  const handleSearchCompanies = useCallback(async () => {
    setCompanyError('')
    setLoadingCompanies(true)
    setCompanies([])
    setCompanySummary('')
    setActiveAgentId(ICP_AGENT_ID)

    const message = `Search for companies matching these ICP criteria:
Industry: ${industry || 'Any'}
Company Size: ${minSize || '0'} to ${maxSize || '10000'} employees
Keywords: ${keywords || 'technology'}
Return matching organizations with their details.`

    try {
      const result = await callAIAgent(message, ICP_AGENT_ID)
      const data = extractAgentData(result)

      if (data) {
        const companiesArr = Array.isArray(data?.companies) ? data.companies : []
        setCompanies(companiesArr)
        setCompanySummary(typeof data?.summary === 'string' ? data.summary : '')
        if (companiesArr.length === 0) {
          setCompanyError('No companies found matching your criteria. Try broadening your search.')
        }
      } else {
        setCompanyError('Unable to parse agent response. Please try again.')
      }
    } catch {
      setCompanyError('An error occurred while searching. Please try again.')
    } finally {
      setLoadingCompanies(false)
      setActiveAgentId(null)
    }
  }, [industry, minSize, maxSize, keywords])

  const handleSelectCompany = useCallback((company: Company) => {
    setSelectedCompany(company)
    setProspects([])
    setProspectSummary('')
    setProspectError('')
    setJobTitleFilter('')
    setActiveTab('prospects')
  }, [])

  const handleFindProspects = useCallback(async () => {
    const target = showSample ? SAMPLE_COMPANIES[0] : selectedCompany
    if (!target) return

    setProspectError('')
    setLoadingProspects(true)
    setProspects([])
    setProspectSummary('')
    setActiveAgentId(PROSPECT_AGENT_ID)

    const message = `Find prospects at the company "${target.name}" (domain: ${target.domain}).
${jobTitleFilter ? `Filter by job titles related to: ${jobTitleFilter}` : 'Focus on decision-makers: CTO, VP Engineering, Head of Product, CEO, COO, Director of Engineering.'}
Return contact details for relevant people at this company.`

    try {
      const result = await callAIAgent(message, PROSPECT_AGENT_ID)
      const data = extractAgentData(result)

      if (data) {
        const prospectsArr = Array.isArray(data?.prospects) ? data.prospects : []
        setProspects(prospectsArr)
        setProspectSummary(typeof data?.summary === 'string' ? data.summary : '')
        if (prospectsArr.length === 0) {
          setProspectError('No prospects found. Try adjusting your job title filter.')
        }
      } else {
        setProspectError('Unable to parse agent response. Please try again.')
      }
    } catch {
      setProspectError('An error occurred while searching. Please try again.')
    } finally {
      setLoadingProspects(false)
      setActiveAgentId(null)
    }
  }, [selectedCompany, jobTitleFilter, showSample])

  const copyToClipboard = useCallback((email: string) => {
    navigator.clipboard.writeText(email)
    setCopiedEmail(email)
    setTimeout(() => setCopiedEmail(null), 2000)
  }, [])

  const handleBackToSearch = useCallback(() => {
    setActiveTab('search')
  }, [])

  // ── Render ──────────────────────────────────────────────────────
  return (
    <div
      className="min-h-screen font-sans"
      style={{
        background: 'linear-gradient(135deg, hsl(160 40% 94%) 0%, hsl(180 35% 93%) 30%, hsl(160 35% 95%) 60%, hsl(140 40% 94%) 100%)',
      }}
    >
      {/* ── Header ─────────────────────────────────────────────── */}
      <header className="border-b border-white/30 backdrop-blur-[16px] bg-white/50 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Title */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[10px] bg-emerald-600 flex items-center justify-center shadow-md shadow-emerald-600/20">
                <HiSearch className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-foreground leading-tight">ICP Prospector</h1>
                <p className="text-xs text-muted-foreground">Discover ideal companies and prospects</p>
              </div>
            </div>

            {/* Sample Data Toggle */}
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <span className="text-xs font-medium text-muted-foreground">Sample Data</span>
              <div className="relative">
                <input
                  type="checkbox"
                  checked={showSample}
                  onChange={(e) => setShowSample(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-gray-300 peer-checked:bg-emerald-500 rounded-full transition-colors duration-200" />
                <div className="absolute left-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-transform duration-200 peer-checked:translate-x-4" />
              </div>
            </label>
          </div>

          {/* ── Tabs ─────────────────────────────────────────────── */}
          <div className="flex gap-1 -mb-px">
            <button
              type="button"
              onClick={() => setActiveTab('search')}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors duration-200 cursor-pointer ${activeTab === 'search' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
            >
              <span className="flex items-center gap-1.5">
                <HiOfficeBuilding className="w-4 h-4" />
                ICP Search
              </span>
            </button>
            {(displaySelectedCompany || activeTab === 'prospects') && (
              <button
                type="button"
                onClick={() => { if (displaySelectedCompany) setActiveTab('prospects') }}
                className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors duration-200 cursor-pointer ${activeTab === 'prospects' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
              >
                <span className="flex items-center gap-1.5">
                  <HiUsers className="w-4 h-4" />
                  Prospects
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ── Content ────────────────────────────────────────────── */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-32">
        {activeTab === 'search' ? (
          <>
            {/* ── Filter Card ──────────────────────────────────── */}
            <div className="rounded-[14px] p-6 backdrop-blur-[16px] bg-white/75 border border-white/20 shadow-md mb-6">
              <h2 className="text-base font-semibold text-foreground mb-4 flex items-center gap-2">
                <HiSearch className="w-5 h-5 text-emerald-600" />
                Define Your ICP Criteria
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                {/* Industry */}
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">Industry</label>
                  <div className="relative">
                    <HiBriefcase className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="e.g. SaaS, FinTech, HealthTech"
                      value={showSample ? 'SaaS / Cloud Computing' : industry}
                      onChange={(e) => setIndustry(e.target.value)}
                      disabled={showSample}
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-[10px] bg-white/80 border border-border/60 text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 transition-all duration-200 disabled:opacity-60"
                    />
                  </div>
                </div>

                {/* Keywords */}
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">Keywords</label>
                  <div className="relative">
                    <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="e.g. AI, analytics, automation"
                      value={showSample ? 'analytics, data, AI' : keywords}
                      onChange={(e) => setKeywords(e.target.value)}
                      disabled={showSample}
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-[10px] bg-white/80 border border-border/60 text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 transition-all duration-200 disabled:opacity-60"
                    />
                  </div>
                </div>

                {/* Min Employees */}
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">Min Employees</label>
                  <div className="relative">
                    <HiUsers className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="number"
                      placeholder="e.g. 50"
                      value={showSample ? '50' : minSize}
                      onChange={(e) => setMinSize(e.target.value)}
                      disabled={showSample}
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-[10px] bg-white/80 border border-border/60 text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 transition-all duration-200 disabled:opacity-60"
                    />
                  </div>
                </div>

                {/* Max Employees */}
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">Max Employees</label>
                  <div className="relative">
                    <HiUsers className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="number"
                      placeholder="e.g. 500"
                      value={showSample ? '500' : maxSize}
                      onChange={(e) => setMaxSize(e.target.value)}
                      disabled={showSample}
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-[10px] bg-white/80 border border-border/60 text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 transition-all duration-200 disabled:opacity-60"
                    />
                  </div>
                </div>
              </div>

              {/* Search Button */}
              <button
                type="button"
                onClick={handleSearchCompanies}
                disabled={loadingCompanies || (!hasSearchCriteria && !showSample)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-[10px] bg-emerald-600 text-white hover:bg-emerald-700 active:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-md shadow-emerald-600/20 hover:shadow-lg hover:shadow-emerald-600/30 cursor-pointer"
              >
                {loadingCompanies ? (
                  <>
                    <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Searching...
                  </>
                ) : (
                  <>
                    <HiSearch className="w-4 h-4" />
                    Find ICP Companies
                  </>
                )}
              </button>
            </div>

            {/* ── Summary ──────────────────────────────────────── */}
            {displayCompanySummary && (
              <div className="rounded-[14px] p-4 backdrop-blur-[16px] bg-emerald-50/60 border border-emerald-200/40 shadow-sm mb-6">
                <div className="text-sm text-emerald-800">
                  {renderMarkdown(displayCompanySummary)}
                </div>
              </div>
            )}

            {/* ── Error ────────────────────────────────────────── */}
            {companyError && !showSample && (
              <div className="rounded-[14px] p-4 backdrop-blur-[16px] bg-red-50/60 border border-red-200/40 shadow-sm mb-6">
                <p className="text-sm text-red-700">{companyError}</p>
              </div>
            )}

            {/* ── Loading Skeletons ────────────────────────────── */}
            {loadingCompanies && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <SkeletonCard key={n} />
                ))}
              </div>
            )}

            {/* ── Company Results Grid ─────────────────────────── */}
            {!loadingCompanies && displayCompanies.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {displayCompanies.map((company, idx) => (
                  <CompanyCard
                    key={`${company.name ?? ''}-${idx}`}
                    company={company}
                    onSelect={handleSelectCompany}
                  />
                ))}
              </div>
            )}

            {/* ── Empty State ──────────────────────────────────── */}
            {!loadingCompanies && displayCompanies.length === 0 && !companyError && (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="w-16 h-16 rounded-full bg-emerald-100/60 flex items-center justify-center mb-4">
                  <HiOfficeBuilding className="w-8 h-8 text-emerald-400" />
                </div>
                <h3 className="text-base font-semibold text-foreground mb-1.5">No companies yet</h3>
                <p className="text-sm text-muted-foreground max-w-sm">
                  Define your ICP criteria above to discover matching companies. Use industry, company size, and keywords to narrow your search.
                </p>
              </div>
            )}
          </>
        ) : (
          /* ── Prospects Tab ─────────────────────────────────────── */
          <>
            {/* Back Button */}
            <button
              type="button"
              onClick={handleBackToSearch}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground mb-4 transition-colors duration-200 cursor-pointer"
            >
              <HiArrowLeft className="w-4 h-4" />
              Back to ICP Search
            </button>

            {/* ── Selected Company Card ────────────────────────── */}
            {displaySelectedCompany && (
              <div className="rounded-[14px] p-6 backdrop-blur-[16px] bg-white/75 border border-white/20 shadow-md mb-6">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
                  <div>
                    <h2 className="text-xl font-semibold text-foreground">{displaySelectedCompany.name ?? 'Selected Company'}</h2>
                    {displaySelectedCompany.domain && (
                      <a
                        href={displaySelectedCompany.domain.startsWith('http') ? displaySelectedCompany.domain : `https://${displaySelectedCompany.domain}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm text-emerald-600 hover:text-emerald-700 hover:underline mt-0.5"
                      >
                        <HiGlobe className="w-3.5 h-3.5" />
                        {displaySelectedCompany.domain}
                        <HiExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {displaySelectedCompany.industry && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100/80 text-emerald-800">
                        <HiBriefcase className="w-3 h-3" />
                        {displaySelectedCompany.industry}
                      </span>
                    )}
                    {displaySelectedCompany.employee_count && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-teal-100/80 text-teal-800">
                        <HiUsers className="w-3 h-3" />
                        {displaySelectedCompany.employee_count} employees
                      </span>
                    )}
                  </div>
                </div>

                {displaySelectedCompany.description && (
                  <p className="text-sm text-muted-foreground mb-3 leading-relaxed">
                    {displaySelectedCompany.description}
                  </p>
                )}

                <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                  {displaySelectedCompany.location && (
                    <span className="inline-flex items-center gap-1">
                      <HiLocationMarker className="w-3.5 h-3.5" />
                      {displaySelectedCompany.location}
                    </span>
                  )}
                  {displaySelectedCompany.founded_year && (
                    <span className="inline-flex items-center gap-1">
                      <HiCalendar className="w-3.5 h-3.5" />
                      Founded {displaySelectedCompany.founded_year}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* ── Prospect Filter ──────────────────────────────── */}
            <div className="rounded-[14px] p-5 backdrop-blur-[16px] bg-white/75 border border-white/20 shadow-md mb-6">
              <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                <HiUsers className="w-4 h-4 text-emerald-600" />
                Find Prospects
              </h3>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1 relative">
                  <HiBriefcase className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Filter by job title (optional) e.g. CTO, VP, Director"
                    value={jobTitleFilter}
                    onChange={(e) => setJobTitleFilter(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-[10px] bg-white/80 border border-border/60 text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 transition-all duration-200"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleFindProspects}
                  disabled={loadingProspects}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium rounded-[10px] bg-emerald-600 text-white hover:bg-emerald-700 active:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-md shadow-emerald-600/20 hover:shadow-lg hover:shadow-emerald-600/30 cursor-pointer whitespace-nowrap"
                >
                  {loadingProspects ? (
                    <>
                      <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Searching...
                    </>
                  ) : (
                    <>
                      <HiUsers className="w-4 h-4" />
                      Find Prospects
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* ── Prospect Summary ─────────────────────────────── */}
            {displayProspectSummary && (
              <div className="rounded-[14px] p-4 backdrop-blur-[16px] bg-emerald-50/60 border border-emerald-200/40 shadow-sm mb-6">
                <div className="text-sm text-emerald-800">
                  {renderMarkdown(displayProspectSummary)}
                </div>
              </div>
            )}

            {/* ── Prospect Error ───────────────────────────────── */}
            {prospectError && !showSample && (
              <div className="rounded-[14px] p-4 backdrop-blur-[16px] bg-red-50/60 border border-red-200/40 shadow-sm mb-6">
                <p className="text-sm text-red-700">{prospectError}</p>
              </div>
            )}

            {/* ── Loading Skeleton Table ───────────────────────── */}
            {loadingProspects && (
              <div className="rounded-[14px] overflow-hidden backdrop-blur-[16px] bg-white/75 border border-white/20 shadow-md">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border/40">
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Name</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Job Title</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Email</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">LinkedIn</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Phone</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Dept</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[1, 2, 3, 4].map((n) => (
                      <SkeletonTableRow key={n} />
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* ── Prospect Results Table ───────────────────────── */}
            {!loadingProspects && displayProspects.length > 0 && (
              <div className="rounded-[14px] overflow-hidden backdrop-blur-[16px] bg-white/75 border border-white/20 shadow-md overflow-x-auto">
                <table className="w-full min-w-[700px]">
                  <thead>
                    <tr className="border-b border-border/40 bg-emerald-50/30">
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Name</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Job Title</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Email</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">LinkedIn</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Phone</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Dept</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayProspects.map((prospect, idx) => (
                      <tr
                        key={`${prospect.name ?? ''}-${idx}`}
                        className={`border-b border-border/20 transition-colors duration-150 hover:bg-emerald-50/40 ${idx % 2 === 0 ? 'bg-transparent' : 'bg-emerald-25/10'}`}
                      >
                        <td className="px-4 py-3 text-sm font-medium text-foreground">{prospect.name ?? '-'}</td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">{prospect.job_title ?? '-'}</td>
                        <td className="px-4 py-3">
                          {prospect.email ? (
                            <span className="inline-flex items-center gap-1.5">
                              <span className="text-sm text-foreground">{prospect.email}</span>
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); copyToClipboard(prospect.email); }}
                                className="p-1 rounded-md hover:bg-emerald-100/60 transition-colors duration-150 cursor-pointer"
                                title="Copy email"
                              >
                                {copiedEmail === prospect.email ? (
                                  <span className="text-xs text-emerald-600 font-medium">Copied</span>
                                ) : (
                                  <HiClipboardCopy className="w-3.5 h-3.5 text-muted-foreground hover:text-emerald-600" />
                                )}
                              </button>
                            </span>
                          ) : (
                            <span className="text-sm text-muted-foreground">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {prospect.linkedin_url ? (
                            <a
                              href={prospect.linkedin_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-sm text-emerald-600 hover:text-emerald-700 hover:underline"
                            >
                              Profile
                              <HiExternalLink className="w-3 h-3" />
                            </a>
                          ) : (
                            <span className="text-sm text-muted-foreground">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {prospect.phone ? (
                            <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
                              <HiPhone className="w-3 h-3" />
                              {prospect.phone}
                            </span>
                          ) : (
                            <span className="text-sm text-muted-foreground">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {prospect.department ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100/60 text-emerald-800">
                              {prospect.department}
                            </span>
                          ) : (
                            <span className="text-sm text-muted-foreground">-</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* ── Prospect Empty State ─────────────────────────── */}
            {!loadingProspects && displayProspects.length === 0 && !prospectError && (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-14 h-14 rounded-full bg-emerald-100/60 flex items-center justify-center mb-4">
                  <HiUsers className="w-7 h-7 text-emerald-400" />
                </div>
                <h3 className="text-base font-semibold text-foreground mb-1.5">No prospects yet</h3>
                <p className="text-sm text-muted-foreground max-w-sm">
                  Click &quot;Find Prospects&quot; to discover contacts and decision-makers at this company.
                </p>
              </div>
            )}
          </>
        )}
      </main>

      {/* ── Agent Status Footer ────────────────────────────────── */}
      <div className="fixed bottom-4 right-4 z-20 w-72">
        <AgentStatusPanel activeAgentId={activeAgentId} />
      </div>
    </div>
  )
}
