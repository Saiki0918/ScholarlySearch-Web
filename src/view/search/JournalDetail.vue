<template>
  <div class="detail-content journal-detail">
    <dl class="journal-summary" :class="{ 'journal-summary--with-ccf': item.ccf.length }">
      <div>
        <dt>
          <IconGlyph name="chart-column-increasing" />
          期刊影响因子
          <span class="metric-unit">IF</span>
          <JournalMetricHelp
            label="期刊影响因子"
            description="某一年中，该刊前两年发表的内容获得的引用次数，除以这两年发表的可引用文献数。" />
        </dt>
        <dd class="metric-value">{{ item.impactFactor ?? '—' }}</dd>
      </div>
      <div>
        <dt>
          <IconGlyph name="database" />
          收录信息
          <JournalMetricHelp
            label="收录信息"
            description="显示收录该期刊的文献索引。SCI、SCIE 等标签分别对应不同的收录类别。" />
        </dt>
        <dd v-if="item.indexes?.length">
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
        <dd v-else class="metric-note journal-indexes">暂无收录数据</dd>
      </div>
      <div v-if="item.ccf.length">
        <dt>
          <IconGlyph name="tag" />
          CCF 推荐期刊
          <JournalMetricHelp
            label="CCF 推荐期刊"
            description="计算机领域的期刊推荐等级，分为 A、B、C。等级对应所列的专业领域与目录版本。" />
        </dt>
        <dd class="metric-value journal-ccf">{{ ccfRatings }}</dd>
        <dd v-for="entry in item.ccf" :key="entry.field + entry.rating" class="metric-note">
          CCF {{ entry.rating }}：{{ entry.field }} · {{ entry.version }}
        </dd>
      </div>
    </dl>

    <section class="detail-section">
      <h3>基本信息</h3>
      <div class="journal-info-card">
        <dl
          v-if="item.issns?.length || item.publisher || item.country || item.oaType"
          class="journal-basics">
          <div v-if="item.issns?.length">
            <dt class="journal-info-label">
              <IconGlyph name="hash" />
              ISSN：
            </dt>
            <dd class="badge-set">
              <MetadataPill
                v-for="issn in item.issns"
                :key="issn"
                as="button"
                class="copy-issn"
                type="button"
                :aria-label="'复制 ISSN ' + issn"
                @click="copyIssn(issn)">
                {{ issn }}
                <IconGlyph :name="copied === issn ? 'check' : 'copy'" />
              </MetadataPill>
            </dd>
          </div>
          <div v-if="item.publisher">
            <dt class="journal-info-label">
              <IconGlyph name="building" />
              出版商：
            </dt>
            <dd>{{ item.publisher }}</dd>
          </div>
          <div v-if="item.country">
            <dt class="journal-info-label">
              <IconGlyph name="globe" />
              国家 / 地区：
            </dt>
            <dd>{{ item.country }}</dd>
          </div>
          <div v-if="item.oaType">
            <dt class="journal-info-label">
              <IconGlyph name="lock-open" />
              开放获取：
            </dt>
            <dd>
              <MetadataPill tone="neutral">{{ journalAccessLabels[item.oaType] }}</MetadataPill>
            </dd>
          </div>
        </dl>
        <p v-if="copyStatus" class="copy-status muted" role="status">{{ copyStatus }}</p>
        <dl class="journal-classification">
          <dt class="journal-info-label">
            <IconGlyph name="tag" />
            学科领域
          </dt>
          <dd>
            <ul v-if="subjects.size" class="journal-subjects">
              <li v-for="[major, minors] in subjects" :key="major">
                <dl class="journal-subject-group">
                  <div v-if="major" class="journal-subject-field">
                    <dt>大类</dt>
                    <dd>
                      <MetadataPill tone="accent">{{ major }}</MetadataPill>
                    </dd>
                  </div>
                  <div v-if="minors.size" class="journal-subject-field">
                    <dt>小类</dt>
                    <dd>
                      <ul class="badge-set journal-subject-minors">
                        <li v-for="minor in minors" :key="minor">
                          <MetadataPill tone="accent">{{ minor }}</MetadataPill>
                        </li>
                      </ul>
                    </dd>
                  </div>
                </dl>
              </li>
            </ul>
            <p v-else class="journal-subject-empty muted">暂无学科分类。</p>
          </dd>
        </dl>
      </div>
    </section>

    <section v-if="metrics.length" class="detail-section journal-other-metrics">
      <h3>其他期刊指标</h3>
      <dl class="journal-metrics">
        <div v-for="metric in metrics" :key="metric.label">
          <dt>
            {{ metric.label }}
            <JournalMetricHelp :label="metric.label" :description="metric.description" />
          </dt>
          <dd class="metric-value">{{ metric.value }}</dd>
          <dd v-if="metric.year" class="metric-note">{{ metric.year }} 年度</dd>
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
import MetadataPill from '@/components/MetadataPill/index.vue'
import IconGlyph from './IconGlyph.vue'
import JournalMetricHelp from './JournalMetricHelp.vue'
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
    {
      label: 'CiteScore',
      value: item.citeScore,
      description: '该刊四年内发表的纳入统计文献，在同一四年间平均获得的引用次数。',
    },
    {
      label: 'SJR',
      value: item.sjr,
      year: item.scimagoYear,
      description: '衡量期刊的引用影响力。计算时会根据引用来源期刊的影响力，为引用赋予不同权重。',
    },
    {
      label: 'JCR 分区',
      value: item.jcrQuartiles.join(' / '),
      year: item.jcrYear,
      description:
        '按期刊影响因子在学科内的排名划分为 Q1 至 Q4，Q1 为最高分区。同一期刊在不同学科中可能有不同分区。',
    },
    {
      label: '新锐分区',
      value: item.letpubPartition ? item.letpubPartition + ' 区' : null,
      description: '新锐期刊分区体系中的期刊等级，从 1 区到 4 区，1 区为最高分区。',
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
