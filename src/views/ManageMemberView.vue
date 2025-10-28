<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import type { User } from '@/types'; 
import UserService from '@/services/UserService'; 
import { useMessageStore } from '@/stores/message'; 
import { useRouter } from 'vue-router'; // Import router for navigation
import BaseInput from '@/components/BaseInput.vue'; 

// --- State ---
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
  const totalUsers = ref(0);
  
  UserService.getUsers(page, size, searchTerm.value)
    .then(response => {
      users.value = response.data;
      totalUsers.value = parseInt(response.headers['x-total-count'] || '0');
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

  if (newRole === 'MEMBER') {
    UserService.upgradeUserToMember(user.id)
      .then(response => {
        const index = users.value.findIndex(u => u.id === user.id);
        if (index !== -1) users.value[index] = response.data;
        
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
        const index = users.value.findIndex(u => u.id === user.id);
        if (index !== -1) users.value[index] = response.data;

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
// --- Computed Property Chain ---
// All computed properties now use the live 'users' ref from the API

// 1. Filter by Search Term
// NOTE: This search is CLIENT-SIDE. The backend search is only triggered by fetchUsers().
const searchedUsers = computed(() => {
  if (!searchTerm.value) {
    return users.value; // <-- Use live 'users' ref
  }
  const lowerSearch = searchTerm.value.toLowerCase();
  return users.value.filter(user => // <-- Use live 'users' ref
    user.firstname.toLowerCase().includes(lowerSearch) ||
    user.lastname.toLowerCase().includes(lowerSearch) ||
    user.email.toLowerCase().includes(lowerSearch)
  );
});

// 2. Filter by Role
const roleFilteredUsers = computed(() => {
  if (roleFilter.value === 'ALL') {
    return searchedUsers.value;
  }
  return searchedUsers.value.filter(user => 
    getUserRole(user) === roleFilter.value
  );
});

// 3. Sort the results
const sortedUsers = computed(() => {
  const usersToSort = [...roleFilteredUsers.value];
  const [key, direction] = sortKey.value.split('-') as ['id' | 'name' | 'email', 'asc' | 'desc'];
  const dir = direction === 'asc' ? 1 : -1;

  return usersToSort.sort((a, b) => {
    if (key === 'id') {
      return (a.id - b.id) * dir;
    }
    if (key === 'name') {
      const nameA = a.firstname + a.lastname;
      const nameB = b.firstname + b.lastname;
      return nameA.localeCompare(nameB) * dir;
    }
    if (key === 'email') {
      return a.email.localeCompare(b.email) * dir;
    }
    return 0;
  });
});

const totalPages = computed(() => {
  return Math.ceil(totalUsers.value / pageSize.value);
});

const paginatedUsers = computed(() => {
  if (!sortedUsers.value) return [];
  const start = (currentPage.value - 1) * pageSize.value;
  const end = start + pageSize.value;
  return sortedUsers.value.slice(start, end);
});

watch([pageSize, roleFilter, sortKey], () => {
  currentPage.value = 1;
});

watch([searchTerm, pageSize, currentPage], () => {
    fetchUsers();
});

const scrollToTop = () => {
  window.scrollTo({ top: 200, behavior: 'smooth' });
}

function goToPage(page: number) {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page;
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
  <div class="min-h-screen bg-gray-100 p-8">
    <div class="pt-8 pb-4 text-center mb-4">
      <h1 class="text-7xl font-bold text-black">Manage Member</h1>
    </div>

    <div class="max-w-5xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden">
      
      <!-- Filter Bar -->
      <div class="p-6 border-b border-gray-200">
        <div class="flex flex-col md:flex-row gap-4">
          
          <!-- Search Bar -->
          <div class="relative flex-1">
            <BaseInput 
              v-model="searchTerm"
              @keydown.enter="fetchUsers"
              placeholder="Search by name or email... (Press Enter)"
              label="Search by name or email..."
              class="w-full bg-[#78788029] border-gray-300"
            />
          </div>

          <!-- Role Filter Dropdown -->
          <div class="w-full md:w-auto">
            <select 
              id="role-filter" 
              v-model="roleFilter"
              class="w-full h-full px-4 py-3 rounded-xl border-2 border-gray-300 focus:ring-green-500 focus:border-green-500 transition"
            >
              <option value="ALL">All Roles</option>
              <option value="READER">Reader Only</option>
              <option value="MEMBER">Member Only</option>
              <option value="ADMIN">Admin Only</option>
            </select>
          </div>

          <!-- Sort By ID Dropdown -->
          <div class="w-full md:w-auto">
            <select 
              id="sort-key" 
              v-model="sortKey"
              class="w-full h-full px-4 py-3 rounded-xl border-2 border-gray-300 focus:ring-green-500 focus:border-green-500 transition"
            >
              <option value="id-asc">Sort by ID (Asc)</option>
              <option value="id-desc">Sort by ID (Desc)</option>
            </select>
          </div>

          <!-- Page Size Dropdown -->
          <div class="w-full md:w-auto">
            <select 
              id="page-size" 
              v-model="pageSize"
              class="w-full h-full px-4 py-3 rounded-xl border-2 border-gray-300 focus:ring-green-500 focus:border-green-500 transition"
            >
              <option :value="4">4 per page</option>
              <option :value="8">8 per page</option>
              <option :value="10">10 per page</option>
            </select>
          </div>
        </div>
      </div>

      <!-- User Table -->
      <div class="overflow-x-auto">
        <table class="w-full text-left table-auto">
          <!-- Table Header -->
          <thead class="bg-gray-50 border-b border-gray-200">
            <tr>
              <!-- Clickable Name Header -->
              <th 
                class="px-6 py-4 text-xl font-semibold text-gray-600 uppercase tracking-wider w-2/5 cursor-pointer hover:bg-gray-100 transition"
                @click="toggleSort('name')"
              >
                <div class="flex items-center gap-2">
                  <span>ชื่อ (Name)</span>
                  <span v-if="sortKey.startsWith('name')" class="text-gray-400">
                    <span v-if="sortKey.endsWith('asc')">▲</span>
                    <span v-else>▼</span>
                  </span>
                </div>
              </th>
              
              <!-- Clickable Email Header -->
              <th 
                class="px-6 py-4 text-xl font-semibold text-gray-600 uppercase tracking-wider w-2/5 cursor-pointer hover:bg-gray-100 transition"
                @click="toggleSort('email')"
              >
                <div class="flex items-center gap-2">
                  <span>อีเมล (Email)</span>
                  <span v-if="sortKey.startsWith('email')" class="text-gray-400">
                    <span v-if="sortKey.endsWith('asc')">▲</span>
                    <span v-else>▼</span>
                  </span>
                </div>
              </th>
              
              <th class="px-6 py-4 text-xl font-semibold text-gray-600 uppercase tracking-wider w-1/5">
                สถานะ (Status)
              </th>
            </tr>
          </thead>

          <!-- Table Body -->
          <tbody class="divide-y divide-gray-200">
            <!-- No results message -->
            <tr v-if="!sortedUsers || sortedUsers.length === 0">
              <td colspan="3" class="text-center py-12 text-gray-500 text-lg">
                No members found matching your search.
              </td>
            </tr>
            <!-- User rows -->
            <tr v-for="user in paginatedUsers" :key="user.id" class="hover:bg-gray-50 transition-colors">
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
                  <option v-if="getUserRole(user) === 'ADMIN'" value="ADMIN">Admin</option>
                  <option value="READER">Reader</option>
                  <option value="MEMBER">Member</option>
                </select>
                <div v-if="user.roles.includes('ADMIN')" class="text-xs text-gray-500 mt-1">(Admin role cannot be changed)</div>
              
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination Controls -->
      <div class="p-6 border-t border-gray-200">
        <div class="flex flex-col sm:flex-row justify-between items-center gap-4">
          
          <div class="text-base text-gray-700">
            <span v-if="totalPages > 1">
              Page {{ currentPage }} of {{ totalPages }}
              <span class="hidden sm:inline text-gray-400">•</span>
            </span>
            <span v-if="sortedUsers" class="hidden sm:inline">
              <!-- UPDATED: Use totalUsers for the "of" part -->
              Showing {{ paginatedUsers.length }} of {{ totalUsers }} users
            </span>
          </div>

          <div v-if="totalPages > 1" class="flex items-center gap-2">
            <!-- Previous Button -->
            <button
              @click="prevPage"
              :disabled="currentPage === 1"
              class="group flex items-center gap-2 bg-gray-100 hover:bg-[#19B917] hover:text-white text-gray-700 font-medium py-2 px-4 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-sm hover:shadow-md"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path>
              </svg>
              <span class="hidden sm:inline">Previous</span>
            </button>
            
            <!-- Page Numbers -->
            <div class="flex gap-1">
              <template v-for="p in totalPages" :key="p">
                <button
                  v-if="p === 1 || p === totalPages || (p >= currentPage - 2 && p <= currentPage + 2)"
                  @click="goToPage(p)"
                  :class="{
                    'bg-gradient-to-r from-[#19B917] to-green-600 text-white shadow-lg scale-110': p === currentPage,
                    'bg-gray-100 hover:bg-gray-200 text-gray-700': p !== currentPage
                  }"
                  class="w-10 h-10 rounded-xl font-medium transition-all duration-200 hover:shadow-md transform hover:scale-105"
                >
                  {{ p }}
                </button>
                <span v-else-if="(p === currentPage - 3) || (p === currentPage + 3)"
                  class="flex items-center px-2 text-gray-400">
                  ...
                </span>
              </template>
            </div>

            <!-- Next Button -->
            <button
              @click="nextPage"
              :disabled="currentPage === totalPages"
              class="group flex items-center gap-2 bg-gray-100 hover:bg-[#19B917] hover:text-white text-gray-700 font-medium py-2 px-4 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-sm hover:shadow-md"
            >
              <span class="hidden sm:inline">Next</span>
              <svg classS="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
              </svg>
            </button>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>

