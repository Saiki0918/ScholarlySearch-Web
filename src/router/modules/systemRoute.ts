const systemRoutes: any = []
import InitServeConfig from '../../../config/index.ts'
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
