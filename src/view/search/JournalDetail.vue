<template>
  <div class="detail-content journal-detail">
    <dl class="journal-summary" :class="{ 'journal-summary--with-ccf': item.ccf.length }">
      <div>
        <dt>
          <IconGlyph name="chart-column-increasing" />
          期刊影响因子
          <span class="metric-unit">IF</span>
        </dt>
        <dd class="metric-value">{{ item.impactFactor ?? '—' }}</dd>
        <dd class="metric-note">LetPub</dd>
      </div>
      <div>
        <dt>
          <IconGlyph name="database" />
          收录信息
        </dt>
        <template v-if="item.indexes?.length">
          <dd>
            <ul class="badge-set journal-indexes">
              <li v-for="index in item.indexes" :key="index">
                <MetadataPill tone="success" class="journal-index-tag">
                  <strong>{{ index }}</strong>
                  <span v-if="indexLabels[index.toUpperCase()]">
                    {{ indexLabels[index.toUpperCase()] }}
                  </span>
                </MetadataPill>
              </li>
            </ul>
          </dd>
          <dd class="metric-note">来源：LetPub</dd>
        </template>
        <dd v-else class="metric-note journal-indexes">暂无收录数据</dd>
      </div>
      <div v-if="item.ccf.length">
        <dt>
          <IconGlyph name="tag" />
          CCF 推荐期刊
        </dt>
        <dd class="metric-value journal-ccf">{{ ccfRatings }}</dd>
        <dd v-for="entry in item.ccf" :key="entry.field + entry.rating" class="metric-note">
          CCF {{ entry.rating }}：{{ entry.field }} · {{ entry.version }}
        </dd>
      </div>
    </dl>

    <div class="journal-information">
      <section class="detail-section">
        <h3>学科领域</h3>
        <dl v-if="subjects.size || item.scimagoAreas?.length" class="journal-subjects">
          <div v-if="subjects.size" class="journal-info-card">
            <dt>
              <IconGlyph name="tag" />
              LetPub 学科分类
            </dt>
            <dd>
              <ul class="subject-groups">
                <li v-for="[major, minors] in subjects" :key="major">
                  <div v-if="major" class="subject-entry">
                    <span>大类：</span>
                    <strong>{{ major }}</strong>
                  </div>
                  <div v-if="minors.size" class="subject-entry">
                    <span>小类：</span>
                    <ul class="badge-set">
                      <li v-for="minor in minors" :key="minor">
                        <MetadataPill tone="accent">{{ minor }}</MetadataPill>
                      </li>
                    </ul>
                  </div>
                </li>
              </ul>
            </dd>
          </div>
          <div v-if="item.scimagoAreas?.length" class="journal-info-card">
            <dt>
              <IconGlyph name="tag" />
              SCImago 学科大类
            </dt>
            <dd>
              <ul class="badge-set">
                <li v-for="area in item.scimagoAreas" :key="area">
                  <MetadataPill tone="neutral">{{ area }}</MetadataPill>
                </li>
              </ul>
            </dd>
          </div>
        </dl>
        <p v-else class="muted">暂无学科分类。</p>
      </section>
      <section class="detail-section">
        <h3>基本信息</h3>
        <div class="journal-info-card">
          <dl
            v-if="item.issns?.length || item.publisher || item.country || item.oaType"
            class="journal-basics">
            <div v-if="item.issns?.length">
              <dt>ISSN：</dt>
              <dd class="badge-set">
                <button
                  v-for="issn in item.issns"
                  :key="issn"
                  class="metadata-pill copy-issn"
                  type="button"
                  :aria-label="'复制 ISSN ' + issn"
                  @click="copyIssn(issn)">
                  {{ issn }}
                  <IconGlyph :name="copied === issn ? 'check' : 'copy'" />
                </button>
              </dd>
            </div>
            <div v-if="item.publisher">
              <dt>出版商：</dt>
              <dd class="journal-basic-value">
                {{ item.publisher }}
                <span v-if="item.scimagoSourceId" class="journal-basic-source">SCImago</span>
              </dd>
            </div>
            <div v-if="item.country">
              <dt>国家 / 地区：</dt>
              <dd class="journal-basic-value">
                {{ item.country }}
                <span v-if="item.scimagoSourceId" class="journal-basic-source">SCImago</span>
              </dd>
            </div>
            <div v-if="item.oaType">
              <dt>开放获取：</dt>
              <dd>
                <MetadataPill tone="neutral">{{ journalAccessLabels[item.oaType] }}</MetadataPill>
              </dd>
            </div>
          </dl>
          <p v-else class="muted">暂无基本信息。</p>
          <p v-if="copyStatus" class="copy-status muted" role="status">{{ copyStatus }}</p>
        </div>
      </section>
    </div>

    <section v-if="metrics.length" class="detail-section journal-other-metrics">
      <h3>其他期刊指标</h3>
      <dl class="journal-metrics">
        <div v-for="metric in metrics" :key="metric.label">
          <dt>{{ metric.label }}</dt>
          <dd class="metric-value">{{ metric.value }}</dd>
          <dd class="metric-note">{{ metric.note }}</dd>
        </div>
      </dl>
    </section>

    <section v-if="item.scimagoCategories?.length" class="detail-section">
      <div class="detail-section-heading">
        <h3>SCImago 学科分区</h3>
        <span v-if="item.scimagoYear">{{ item.scimagoYear }} 年度</span>
      </div>
      <table class="journal-partitions">
        <thead>
          <tr>
            <th scope="col">学科类别</th>
            <th scope="col">分区</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="category in item.scimagoCategories" :key="category.name">
            <td>{{ category.name }}</td>
            <td>
              <MetadataPill tone="success">{{ category.quartile }}</MetadataPill>
            </td>
          </tr>
        </tbody>
      </table>
    </section>

    <section v-if="item.jcrYear || item.jcrPartitions.length" class="detail-section">
      <div class="detail-section-heading">
        <h3>JCR 学科分区</h3>
        <span v-if="item.jcrYear">{{ item.jcrYear }} 年度</span>
      </div>
      <table v-if="item.jcrPartitions.length" class="journal-partitions">
        <thead>
          <tr>
            <th scope="col">学科类别</th>
            <th scope="col">JIF 分区</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in item.jcrPartitions" :key="row.category">
            <td>{{ row.category }}</td>
            <td>
              <MetadataPill :tone="row.quartile ? 'success' : 'neutral'">
                {{ row.quartile ?? '—' }}
              </MetadataPill>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-else class="muted">该年度暂无学科分区。</p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { JournalDetail } from '@/api/interface/journal'
import IconGlyph from './IconGlyph.vue'
import MetadataPill from './MetadataPill.vue'
import { journalAccessLabels } from './presentation'

const props = defineProps<{ item: JournalDetail }>()
const copied = ref('')
const copyStatus = ref('')
// 仅解释接口返回的收录标签，不根据刊号或分区推断额外的收录关系。
const indexLabels: Partial<Record<string, string>> = {
  SCI: '科学引文索引',
  SCIE: '科学引文索引扩展版',
  SSCI: '社会科学引文索引',
  ESCI: '新兴来源引文索引',
  AHCI: '艺术与人文引文索引',
  SCOPUS: '文献与引文数据库',
  DOAJ: '开放获取期刊目录',
}
const ccfRatings = computed(() =>
  [...new Set(props.item.ccf.map(entry => 'CCF ' + entry.rating))].join(' / '),
)
const subjects = computed(() => {
  // 按 LetPub 大类归并小类，保留同一本期刊的跨学科关系。
  const groups = new Map<string, Set<string>>()
  for (const subject of props.item.subjects ?? []) {
    const major = subject.major?.trim() ?? ''
    const minor = subject.minor?.trim() ?? ''
    if (!major && !minor) continue
    const minors = groups.get(major) ?? new Set<string>()
    if (minor) minors.add(minor)
    groups.set(major, minors)
  }
  return groups
})
const metrics = computed(() => {
  const item = props.item
  return [
    { label: 'CiteScore', value: item.citeScore, note: 'LetPub' },
    {
      label: 'SJR',
      value: item.sjr,
      note: item.scimagoYear ? 'SCImago · ' + item.scimagoYear : 'SCImago',
    },
    {
      label: 'JCR 分区',
      value: item.jcrQuartiles.join(' / '),
      note: item.jcrYear ? item.jcrYear + ' 年度' : 'JCR',
    },
    {
      label: 'LetPub 新锐分区',
      value: item.letpubPartition ? item.letpubPartition + ' 区' : null,
      note: '新锐期刊分区表',
    },
  ].filter(metric => metric.value !== null && metric.value !== '')
})

async function copyIssn(issn: string) {
  try {
    await navigator.clipboard.writeText(issn)
    copied.value = issn
    copyStatus.value = '已复制 ISSN ' + issn
  } catch {
    copyStatus.value = '无法访问剪贴板。'
  }
}
</script>
