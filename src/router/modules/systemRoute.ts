import type { RouteRecordRaw } from 'vue-router'
import InitServeConfig from '../../../config/index.ts'

const systemRoutes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'search',
    component: () => import('@/view/search/SearchWorkspace.vue'),
    meta: { title: '学术检索', standalone: true },
  },
]
if (InitServeConfig.getEnv() === 'development') {
  systemRoutes.push({
    path: '/test',
    name: 'test',
    component: () => import('@/view/index.vue'),
    meta: {
      title: '测试',
    },
  })
}
export default systemRoutes
