export type iconItemType = {
  icon?: string
  text?: string
  disabed?: boolean
  triggerRefClass: string | string[]
  popoverContents: any[] | (() => any[]) // 右键菜单内容，支持函数形式动态生成
  showPopover: boolean
  tooltip?: string
  fn?: Function
  component?: any // 自定义组件
  componentProps?: Record<string, any> // 自定义组件的props，支持函数形式动态生成
  guidEvent?: Function // 记录挂空位置，用于引导事件触发
}[]

export const rightTools: { [key: string]: iconItemType } = {}

// 例子
// export const rightTools: { [key: string]: iconItemType } = {
//   courseHome: [
//     {
//       triggerRefClass: '',
//       showPopover: false,
//       popoverContents: [],
//       component: defineAsyncComponent(
//         () => import('@/layout/components/Head/tools/components/weekToDay.vue'),
//       ),
//       componentProps: () => ({
//        placeholder: '搜索岗位名称',
//        searchEventKey: positionEvenBusKey.SEARCH_POSITION,
//       }),
//     },
//     {
//       icon: 'material-symbols:add-2',
//       showPopover: true,
//       triggerRefClass: 'ml-icon-button',
//       popoverContents: [
//         {
//           showDivider: true,
//           popoverItems: [
//             {
//               icon: 'material-symbols:docs-outline',
//               content: '操作说明',
//               fn: () => {
//                 openUrl(_baseURL.DOC_URL as string, '_blank')
//               },
//             },
//           ],
//         }
//       ],
//       guidEvent: (rect: any) => {},
//     },
//   ],
//   timetableInfo: [
//     {
//       icon: 'material-symbols:save-as-rounded',
//       text: '保存',
//       triggerRefClass: 'ml-header-button',
//       showPopover: false,
//       popoverContents: [],
//       fn: async () => {},
//     },
//   ],
// }
