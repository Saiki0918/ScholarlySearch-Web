import { onBeforeUnmount, ref, shallowRef } from 'vue'
import type { ManageRequestOptions } from '@/api/http/manage'
import { requestError } from './presentation'

export function useVenueSearch<Params, Result>(
  search: (_params: Params, _options: ManageRequestOptions) => Promise<Result>,
) {
  const result = shallowRef<Result | null>(null)
  const busy = ref(false)
  const error = ref('')
  let active: AbortController | undefined
  let previous: Params | undefined

  async function load(params: Params) {
    // 期刊和会议各自取消过期请求，避免旧筛选覆盖新结果。
    active?.abort()
    const controller = new AbortController()
    active = controller
    previous = params
    result.value = null
    error.value = ''
    busy.value = true
    try {
      const response = await search(params, { signal: controller.signal, skipErrorMessage: true })
      if (!controller.signal.aborted) result.value = response
    } catch (cause) {
      if (!controller.signal.aborted) error.value = requestError(cause, '无法加载目录，请重试。')
    } finally {
      if (!controller.signal.aborted) busy.value = false
    }
  }

  function retry() {
    if (previous !== undefined) void load(previous)
  }

  onBeforeUnmount(() => active?.abort())
  return { result, busy, error, load, retry }
}
