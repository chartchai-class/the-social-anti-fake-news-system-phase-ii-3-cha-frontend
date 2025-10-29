import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import NewsDetailView from '@/views/news/DetailVeiw.vue'
import NewsVoteView from '@/views/news/VoteView.vue'
import NewsLayoutView from '@/views/news/LayoutView.vue'
import AdminLayoutView from '@/views/admin/AdminLayoutView.vue'
import NotFoundView from '@/views/NotFoundView.vue'
import NetworkErrorView from '@/views/NetworkErrorView.vue'
import nProgress from 'nprogress'
import NewsService from '@/services/NewsService'
import CommentListView from '@/views/news/CommentListView.vue'
import LoginView from '@/views/LoginView.vue'
import RegisterView from '../views/RegisterView.vue'
import { useNewsStore } from '@/stores/new'
import ProfileView from '@/views/ProfileView.vue';
import ManageMemberView from '@/views/admin/ManageMemberView.vue';
import AddNewsView from '@/views/news/AddNewsView.vue'
import DeletedNewsView from '@/views/admin/DeletedNewsView.vue'
import DeletedCommentsView from '@/views/admin/DeletedCommentsView.vue'

const routes: Array<RouteRecordRaw> = [
  {
    path: '/',
    name: 'home-view',
    component: HomeView
  },
  {
    path: '/add-news',
    name: 'add-news-view',
    component: AddNewsView,
    meta: { requiresAuth: true }
  },
  {
    path: '/profile',
    name: 'profile-view',
    component: ProfileView,
    meta: { requiresAuth: true }
  },
  {
    path: '/login',
    name: 'login',
    component: LoginView,
  },
  {
    path: '/register',
    name: 'register',
    component: RegisterView,
  },
  {
    path: '/admin',
    component: AdminLayoutView,
    meta: { requiresAuth: true, requiresAdmin: true },
    children: [
      {
        path: '', 
        redirect: { name: 'manage-member-view' } 
      },
      {
        path: 'manage-members',
        name: 'manage-member-view',
        component: ManageMemberView,
      },
      {
        path: 'deleted-news',
        name: 'deleted-news-view',
        component: DeletedNewsView,
      },
      {
        path: 'deleted-comments',
        name: 'deleted-comments-view',
        component: DeletedCommentsView,
      }
    ]
  },
  {
    path: '/news/:id',
    name: 'news-layout-view',
    component: NewsLayoutView,
    props: true,
    beforeEnter: (to) => {
      const id = parseInt(to.params.id as string)
      const newsStore = useNewsStore()
      return NewsService.getNew(id)
        .then(response => {
          newsStore.setNews(response.data)
        }).catch(error => {
          if (error.response && error.response.status === 404) {
            return {
              name: '404-resource-view',
              params: { resource: 'news' }
            }
          } else {
            return { name: 'network-error-view' }
          }
        })
    },
    children: [
      {
        path: '',
        name: 'news-detail-view',
        component: NewsDetailView,
        props: true
      },
      {
        path: "vote",
        name: 'news-vote-view',
        component: NewsVoteView,
        props: true
      },
      {
        path: "comments",
        name: 'news-comment-list-view',
        component: CommentListView,
        props: true
      }
    ]
  },
  {
    path: '/404/:resource',
    name: '404-resource-view',
    component: NotFoundView,
    props: true
  },
  {
    path: '/:catchAll(.*)',
    name: 'not-found',
    component: NotFoundView
  }, {
    path: '/network-error',
    name: 'network-error-view',
    component: NetworkErrorView
  },
]
const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    } else {
      return { top: 0 }
    }
  }
})

router.beforeEach((to, from, next) => {
  nProgress.start();
  next();
});


router.afterEach(() => {
  nProgress.done()
})

export default router

