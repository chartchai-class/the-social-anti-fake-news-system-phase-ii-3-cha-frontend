<script setup lang="ts">
import { ref, computed } from 'vue';
import type { User } from '@/types'; 

const searchTerm = ref('');

const mockUsers = ref<User[]>([
  {
    id: 1,
    firstname: "สมชาย",
    lastname: "ใจดี",
    email: "somchai@email.com",
    profileImageUrl: "https://placehold.co/100x100/EBF4FF/4299E1?text=S",
    roles: ["READER"]
  },
  {
    id: 2,
    firstname: "สมหญิง",
    lastname: "รักเรียน",
    email: "somyimg@email.com",
    profileImageUrl: "https://placehold.co/100x100/F0FFF4/48BB78?text=S",
    roles: ["READER"]
  },
  {
    id: 3,
    firstname: "ประเสริฐ",
    lastname: "ดี",
    email: "prasert@email.com",
    profileImageUrl: "https://placehold.co/100x100/FFFBEB/ECC94B?text=P",
    roles: ["MEMBER", "READER"]
  },
  {
    id: 4,
    firstname: "วิภา",
    lastname: "สวย",
    email: "wipa@email.com",
    profileImageUrl: "https://placehold.co/100x100/FFF5F7/ED64A6?text=W",
    roles: ["MEMBER", "READER"]
  },
  {
    id: 5,
    firstname: "Admin",
    lastname: "User",
    email: "admin@email.com",
    profileImageUrl: "https://placehold.co/100x100/313131/FFFFFF?text=A",
    roles: ["ADMIN", "MEMBER", "READER"]
  }
]);

const filteredUsers = computed(() => {
  if (!searchTerm.value) {
    return mockUsers.value;
  }
  const lowerSearch = searchTerm.value.toLowerCase();
  return mockUsers.value.filter(user =>
    user.firstname.toLowerCase().includes(lowerSearch) ||
    user.lastname.toLowerCase().includes(lowerSearch) ||
    user.email.toLowerCase().includes(lowerSearch)
  );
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
  
  console.log(`Simulating role change for ${user.firstname}: set to ${newRole}`);
  
  const userInRef = mockUsers.value.find(u => u.id === user.id);
  if (userInRef) {
    if (newRole === 'MEMBER') {
      userInRef.roles = ['MEMBER', 'READER'];
    } else {
      userInRef.roles = ['READER'];
    }
  }
}
</script>

<template>
  <div class="min-h-screen bg-gray-100 p-8">
    <div class="p-8 text-center mb-8">
      <h1 class="text-8xl font-bold text-black">Manage Member</h1>
    </div>

    <div class="max-w-8xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden">
      
      <div class="p-6 border-b border-gray-200">
        <div class="relative">
          <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg class="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
            </svg>
          </div>
          <input 
            type="text" 
            v-model="searchTerm"
            placeholder="Search by name or email..."
            class="w-full pl-10 pr-4 py-3 rounded-xl border-2 border-gray-300 focus:ring-green-500 focus:border-green-500 transition bg-[#78788029]"
          />
        </div>
      </div>

      <!-- User Table -->
      <div class="overflow-x-auto">
        <table class="w-full text-left table-auto">
          <!-- Table Header -->
          <thead class="bg-gray-50 border-b border-gray-200">
            <tr>
              <th class="px-6 py-4 text-xl font-semibold text-gray-600 uppercase tracking-wider w-2/5">
                ชื่อ (Name)
              </th>
              <th class="px-6 py-4 text-xl font-semibold text-gray-600 uppercase tracking-wider w-2/5">
                อีเมล (Email)
              </th>
              <th class="px-6 py-4 text-xl font-semibold text-gray-600 uppercase tracking-wider w-1/5">
                สถานะ (Status)
              </th>
            </tr>
          </thead>

          <!-- Table Body -->
          <tbody class="divide-y divide-gray-200">
            <tr vBlock v-if="filteredUsers.length === 0">
              <td colspan="3" class="text-center py-12 text-gray-500">
                No members found matching your search.
              </td>
            </tr>
            <tr v-for="user in filteredUsers" :key="user.id" class="hover:bg-gray-50 transition-colors">
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex items-center">
                  <div class="flex-shrink-0 h-10 w-10">
                    <img class="h-10 w-10 rounded-full object-cover" :src="user.profileImageUrl!" alt="Profile" />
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
                  class="rounded-lg border-2 shadow-sm font-medium transition-all text-base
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
                  <!-- Conditionally show Admin option only if the user is an Admin -->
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
    </div>
  </div>
</template>

