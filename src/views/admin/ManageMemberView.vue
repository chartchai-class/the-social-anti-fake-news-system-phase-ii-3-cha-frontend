<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import type { User } from '@/types';
import UserService from '@/services/UserService';
import { useMessageStore } from '@/stores/message';
import { useRouter } from 'vue-router';
import BaseInput from '@/components/BaseInput.vue';
const searchTerm = ref('');
const roleFilter = ref('ALL');
const sortKey = ref<'id-asc' | 'id-desc' | 'name-asc' | 'name-desc' | 'email-asc' | 'email-desc'>('id-asc');
const currentPage = ref(1);
const pageSize = ref(4);
const totalUsers = ref(0); 
const users = ref<User[]>([]); 
const messageStore = useMessageStore();
const router = useRouter();

function fetchUsers() {
  const page = currentPage.value - 1; 
  const size = pageSize.value;
  const role = roleFilter.value === 'ALL' ? undefined : roleFilter.value; 

  UserService.getUsers(page, size, searchTerm.value, role)
    .then(response => {
      totalUsers.value = parseInt(response.headers['x-total-count'] || '0');
      users.value = response.data;
    })
    .catch(error => {
      console.error("Error fetching users:", error);
      if (error.response && (error.response.status === 401 || error.response.status === 403)) {
        router.push({ name: 'not-found' });
      } else {
        messageStore.updateMessages('Could not fetch user list from the server.');
        setTimeout(() => messageStore.resetMessages(), 4000);
      }
    });
}

onMounted(() => {
  fetchUsers();
});

function getUserRole(user: User): 'ADMIN' | 'MEMBER' | 'READER' {
  if (user.roles.includes('ADMIN')) {
    return 'ADMIN';
  }
  if (user.roles.includes('MEMBER')) {
    return 'MEMBER';
  }
  return 'READER';
}

function handleRoleChange(user: User, event: Event) {
  const selectElement = event.target as HTMLSelectElement;
  const newRole = selectElement.value as 'MEMBER' | 'READER';
  const originalRole = getUserRole(user); 

  const updateLocalUser = (updatedUser: User) => {
    const index = users.value.findIndex(u => u.id === user.id);
    if (index !== -1) users.value[index] = updatedUser;
  };

  if (newRole === 'MEMBER') {
    UserService.upgradeUserToMember(user.id)
      .then(response => {
        updateLocalUser(response.data);
        messageStore.updateMessages(`Upgraded ${user.firstname} to MEMBER`);
        setTimeout(() => messageStore.resetMessages(), 3000);
      })
      .catch(error => {
        console.error("Error upgrading user:", error);
        messageStore.updateMessages('An error occurred while upgrading the user.');
        selectElement.value = originalRole;
      });

  } else if (newRole === 'READER') {
    UserService.downgradeUserToReader(user.id)
      .then(response => {
        updateLocalUser(response.data);
        messageStore.updateMessages(`Downgraded ${user.firstname} to READER`);
        setTimeout(() => messageStore.resetMessages(), 3000);
      })
      .catch(error => {
        console.error("Error downgrading user:", error);
        messageStore.updateMessages('An error occurred while downgrading the user.');
        selectElement.value = originalRole;
      });
  }
}
function toggleSort(column: 'name' | 'email') {
  if (sortKey.value.startsWith(column)) {
    sortKey.value = sortKey.value.endsWith('asc') ? `${column}-desc` : `${column}-asc`;
  } else {
    sortKey.value = `${column}-asc`;
  }
}
const sortedUsers = computed(() => {
  const usersToSort = [...users.value];
  const [key, direction] = sortKey.value.split('-') as ['id' | 'name' | 'email', 'asc' | 'desc'];
  const dir = direction === 'asc' ? 1 : -1;

  return usersToSort.sort((a, b) => {
    if (key === 'id') return (a.id - b.id) * dir;
    if (key === 'name') return (a.firstname + a.lastname).localeCompare(b.firstname + b.lastname) * dir;
    if (key === 'email') return a.email.localeCompare(b.email) * dir;
    return 0;
  });
});

const totalPages = computed(() => {
  return Math.max(1, Math.ceil(totalUsers.value / pageSize.value));
});
watch([roleFilter, sortKey], () => {
  currentPage.value = 1; 
  fetchUsers();        
  scrollToTop();
});

watch([pageSize, currentPage, searchTerm], () => {
  fetchUsers(); 
}, { immediate: false }); 

onMounted(() => {
  fetchUsers();
});

const scrollToTop = () => {
  window.scrollTo({ top: 200, behavior: 'smooth' });
}

function goToPage(page: number) {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page;
    scrollToTop();
  }
}
function prevPage() {
  goToPage(currentPage.value - 1);
}
function nextPage() {
  goToPage(currentPage.value + 1);
}
</script>

<template>
  <div class="min-h-screen bg-gray-100 dark:bg-gradient-to-br dark:from-white dark:via-gray-400 dark:to-indigo-200 p-8">
    <div class="max-w-5xl mx-auto mb-8">
      <div class="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6 border-b-4 border-[#19B917] dark:border-green-500">
        <div class="text-center">
          <h1 class="text-4xl font-bold text-gray-800 dark:text-white mb-2">Manage Members</h1>
          <p class="text-gray-600 dark:text-gray-300">Control user roles and permissions</p>
        </div>
      </div>
    </div>
    <div class="max-w-5xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden">
      <div class="p-6 border-b border-gray-200">
        <div class="flex flex-col md:flex-row gap-4">

          <div class="relative flex-1">
            <BaseInput
              v-model="searchTerm"
              @keydown.enter="fetchUsers"
              placeholder="Search by name or email... (Press Enter)"
              label="Search by name or email..."
              class="w-full rounded-xl bg-[#78788029] border-gray-300"
            />
          </div>
          <div class="w-full md:w-auto">
            <select
              id="role-filter"
              v-model="roleFilter"
              class="w-full h-full px-4 py-3 rounded-xl border-2 border-gray-300 focus:ring-green-500 focus:border-green-500 transition dark:bg-white dark:text-black"
            >
              <option value="ALL">All Roles</option>
              <option value="READER">Reader Only</option>
              <option value="MEMBER">Member Only</option>
              <option value="ADMIN">Admin Only</option>
            </select>
          </div>
          <div class="w-full md:w-auto">
            <select
              id="sort-key"
              v-model="sortKey"
              class="w-full h-full px-4 py-3 rounded-xl border-2 border-gray-300 focus:ring-green-500 focus:border-green-500 transition dark:bg-white dark:text-black"
            >
              <option value="id-asc">Sort by ID (Asc)</option>
              <option value="id-desc">Sort by ID (Desc)</option>
            </select>
          </div>
          <div class="w-full md:w-auto">
            <select
              id="page-size"
              v-model="pageSize"
              class="w-full h-full px-4 py-3 rounded-xl border-2 border-gray-300 focus:ring-green-500 focus:border-green-500 transition dark:bg-white dark:text-black"
            >
              <option :value="4">4 per page</option>
              <option :value="8">8 per page</option>
              <option :value="10">10 per page</option>
            </select>
          </div>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left table-auto">
          <thead class="bg-gray-50 border-b border-gray-200">
            <tr>
              <th
                class="px-6 py-4 text-xl font-semibold text-gray-600 uppercase tracking-wider w-2/5 cursor-pointer hover:bg-gray-100 transition"
                @click="toggleSort('name')"
              >
                <div class="flex items-center gap-2">
                  <span>Name</span>
                  <span v-if="sortKey.startsWith('name')" class="text-gray-400">
                    <span v-if="sortKey.endsWith('asc')">▲</span>
                    <span v-else>▼</span>
                  </span>
                </div>
              </th>

              <th
                class="px-6 py-4 text-xl font-semibold text-gray-600 uppercase tracking-wider w-2/5 cursor-pointer hover:bg-gray-100 transition"
                @click="toggleSort('email')"
              >
                <div class="flex items-center gap-2">
                  <span>Email</span>
                  <span v-if="sortKey.startsWith('email')" class="text-gray-400">
                    <span v-if="sortKey.endsWith('asc')">▲</span>
                    <span v-else>▼</span>
                  </span>
                </div>
              </th>

              <th class="px-6 py-4 text-xl font-semibold text-gray-600 uppercase tracking-wider w-1/5">
                Status
              </th>
            </tr>
          </thead>

          <tbody class="divide-y divide-gray-200">
            <tr v-if="!users || users.length === 0"> 
              <td colspan="3" class="text-center py-12 text-gray-500 text-lg">
                No members found matching your search or filter. 
              </td>
            </tr>
            <tr v-for="user in sortedUsers" :key="user.id" class="hover:bg-gray-50 transition-colors">
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex items-center">
                  <div class="flex-shrink-0 h-10 w-10">
                    <img class="h-10 w-10 rounded-full object-cover" :src="user.profileImageUrl || `https://placehold.co/100x100/eeeeee/313131?text=${user.firstname[0]}`" alt="Profile" />
                  </div>
                  <div class="ml-4">
                    <div class="text-xl font-medium text-gray-900">{{ user.firstname }} {{ user.lastname }}</div>
                    <div class="text-sm text-gray-500" v-if="user.roles.includes('ADMIN')">(Admin)</div>
                  </div>
                </div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="text-xl text-gray-900">{{ user.email }}</div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <select
                  class="rounded-lg border-2 shadow-sm font-medium transition-all text-xl
                         py-2 px-4
                         focus:ring-2 focus:ring-offset-2
                         disabled:opacity-70 disabled:bg-gray-200 disabled:cursor-not-allowed"
                  :class="{
                    'text-indigo-700 bg-indigo-100 border-indigo-300 focus:ring-indigo-500': getUserRole(user) === 'ADMIN',
                    'text-green-700 bg-green-100 border-green-300 focus:ring-green-500': getUserRole(user) === 'MEMBER',
                    'text-gray-700 bg-gray-100 border-gray-300 focus:ring-gray-500': getUserRole(user) === 'READER'
                  }"
                  :disabled="user.roles.includes('ADMIN')"
                  :value="getUserRole(user)"
                  @change="handleRoleChange(user, $event)"
                >
                  <option v-if="getUserRole(user) === 'ADMIN'" value="ADMIN" class="bg-white text-black">Admin</option>
                  <option value="READER" class="bg-white text-black">Reader</option>
                  <option value="MEMBER" class="bg-white text-black">Member</option>
                </select>
                <div v-if="user.roles.includes('ADMIN')" class="text-xs text-gray-500 mt-1">(Admin role cannot be changed)</div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="p-6 border-t border-gray-200">
        <div class="flex flex-col sm:flex-row justify-between items-center gap-4">

          <div class="text-base text-gray-700">
            <span v-if="totalPages > 1">
              Page {{ currentPage }} of {{ totalPages }}
              <span class="hidden sm:inline text-gray-400">•</span>
            </span>
            <span v-if="users" class="hidden sm:inline">
               Showing {{ users.length }} of {{ totalUsers }} users 
            </span>
          </div>
          <div v-if="totalPages > 1" class="flex items-center gap-2">
            <button
              @click="prevPage"
              :disabled="currentPage === 1"
              class="group flex items-center gap-2 bg-gray-100 hover:bg-[#19B917]  hover:text-white text-gray-700 dark:hover:bg-[#2f2b45] font-medium py-2 px-4 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-sm hover:shadow-md"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path>
              </svg>
              <span class="hidden sm:inline">Previous</span>
            </button>

            <div class="flex gap-1">
              <template v-for="p in totalPages" :key="p">
                <button
                  v-if="p === 1 || p === totalPages || (p >= currentPage - 2 && p <= currentPage + 2)"
                  @click="goToPage(p)"
                  :class="{
                    'bg-gradient-to-r from-[#19B917] to-green-600 dark:from-[#262141] dark:to-[#2c2169] text-white shadow-lg scale-110': p === currentPage,
                    'bg-gray-100 hover:bg-gray-200 text-gray-700': p !== currentPage
                  }"
                  class="w-10 h-10 rounded-xl font-medium transition-all duration-200 hover:shadow-md transform hover:scale-105"
                >
                  {{ p }}
                </button>
                <span v-else-if="(p === currentPage - 3 && currentPage > 4) || (p === currentPage + 3 && currentPage < totalPages - 3)"
                  class="flex items-center px-2 text-gray-400">
                  ...
                </span>
              </template>
            </div>
            <button
              @click="nextPage"
              :disabled="currentPage === totalPages"
              class="group flex items-center gap-2 bg-gray-100 hover:bg-[#19B917]  hover:text-white text-gray-700 dark:hover:bg-[#2f2b45] font-medium py-2 px-4 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-sm hover:shadow-md"
            >
              <span class="hidden sm:inline">Next</span>
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
              </svg>
            </button>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>
