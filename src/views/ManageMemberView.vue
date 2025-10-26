<script setup lang="ts">
import { ref } from 'vue';
import type { User } from '@/types'; // Import the new User type

// Hardcoded mock data to build the UI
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

// Helper to determine the displayed role
function getUserRole(user: User): 'MEMBER' | 'READER' {
  if (user.roles.includes('MEMBER')) {
    return 'MEMBER';
  }
  return 'READER';
}

// Mock function for handling the change
function handleRoleChange(user: User, event: Event) {
  const selectElement = event.target as HTMLSelectElement;
  const newRole = selectElement.value as 'MEMBER' | 'READER';
  
  // In this mockup, we'll just log the change.
  // In the real app, this would call UserService.
  console.log(`Simulating role change for ${user.firstname}: set to ${newRole}`);
  
  // To make the UI feel real, we can update the mock data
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
    <!-- Green Header -->
    <div class="bg-[#19B917] p-8 shadow-lg text-center -m-8 mb-8">
      <h1 class="text-5xl font-bold text-white">Manage Member</h1>
    </div>

    <!-- User Table -->
    <div class="max-w-4xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left table-auto">
          <!-- Table Header -->
          <thead class="bg-gray-50 border-b border-gray-200">
            <tr>
              <th class="px-6 py-4 text-sm font-semibold text-gray-600 uppercase tracking-wider">
                ชื่อ (Name)
              </th>
              <th class="px-6 py-4 text-sm font-semibold text-gray-600 uppercase tracking-wider">
                อีเมล (Email)
              </th>
              <th class="px-6 py-4 text-sm font-semibold text-gray-600 uppercase tracking-wider">
                สถานะ (Status)
              </th>
            </tr>
          </thead>

          <!-- Table Body -->
          <tbody class="divide-y divide-gray-200">
            <tr v-for="user in mockUsers" :key="user.id" class="hover:bg-gray-50 transition-colors">
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex items-center">
                  <div class="flex-shrink-0 h-10 w-10">
                    <img class.="h-10 w-10 rounded-full object-cover" :src="user.profileImageUrl!" alt="Profile" />
                  </div>
                  <div class="ml-4">
                    <div class="text-sm font-medium text-gray-900">{{ user.firstname }} {{ user.lastname }}</div>
                    <div class="text-sm text-gray-500" v-if="user.roles.includes('ADMIN')">(Admin)</div>
                  </div>
                </div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="text-sm text-gray-900">{{ user.email }}</div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <!-- Role Dropdown -->
                <select
                  class="rounded-lg border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500 text-sm"
                  :class="{
                    'text-green-700 bg-green-100 border-green-300': getUserRole(user) === 'MEMBER',
                    'text-gray-700 bg-gray-100 border-gray-300': getUserRole(user) === 'READER'
                  }"
                  :disabled="user.roles.includes('ADMIN')"
                  :value="getUserRole(user)"
                  @change="handleRoleChange(user, $event)"
                >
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

