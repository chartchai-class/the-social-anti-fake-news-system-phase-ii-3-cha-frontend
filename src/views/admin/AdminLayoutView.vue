<script setup lang="ts">
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">

    <div class="bg-white shadow-sm border-b border-gray-200">
      <div class="container mx-auto px-4 py-6">
        <div class="max-w-4xl mx-auto">
          <!-- Back Button to Home -->
          <div class="mb-4">
            <RouterLink :to="{ name: 'home-view' }"
              class="inline-flex items-center gap-2 text-gray-600 hover:text-[#19B917] font-medium transition-colors duration-200 group">
              <svg class="w-5 h-5 transition-transform group-hover:-translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path>
              </svg>
              <span>Back to Home</span>
            </RouterLink>
          </div>
            <h1 class="text-4xl font-semibold text-center text-green-600">Admin Dashboard</h1>
        </div>
      </div>
    </div>

    <!-- Navigation Tabs Section -->
    <div class="sticky top-0 z-30 bg-white/95 backdrop-blur-md shadow-sm border-b border-gray-100">
      <div class="container mx-auto px-4 py-4">
        <nav class="flex justify-center">
          <div class="inline-flex bg-gray-100 rounded-2xl p-1 shadow-inner">

            <!-- Link to Manage Members -->
            <RouterLink :to="{ name: 'manage-member-view' }"
                        class="nav-tab"
                        :class="{ 'nav-tab-active': $route.name === 'manage-member-view' }">
              <svg class="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 3C14.21 3 16 4.79 16 7S14.21 11 12 11 8 9.21 8 7 9.79 3 12 3M16 13.54C16 14.6 15.6 17.5 12 17.5 8.4 17.5 8 14.6 8 13.54 5.61 14.24 4 15.5 4 17V20H20V17C20 15.5 18.39 14.24 16 13.54Z" />
              </svg>
              <span class="font-medium">Manage Members</span>
            </RouterLink>

            <RouterLink :to="{ name: 'deleted-news-view' }"
                        class="nav-tab"
                        :class="{ 'nav-tab-active': $route.name === 'deleted-news-view' }">
               <svg class="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                 <path d="M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z" />
               </svg>
              <span class="font-medium">Deleted News</span>
            </RouterLink>

            <RouterLink :to="{ name: 'deleted-comments-view' }"
                        class="nav-tab"
                        :class="{ 'nav-tab-active': $route.name === 'deleted-comments-view' }">
               <svg class="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M9,22A1,1 0 0,1 8,21V18H4A2,2 0 0,1 2,16V4C2,2.89 2.9,2 4,2H20A2,2 0 0,1 22,4V16A2,2 0 0,1 20,18H13.9L10.2,21.71C10,21.9 9.75,22 9.5,22V22H9M18,14V12H6V14H18M18,10V8H6V10H18Z" />
               </svg>
              <span class="font-medium">Deleted Comments</span>
            </RouterLink>

          </div>
        </nav>
      </div>
    </div>

    <div class="mx-auto">
      <div class="mx-auto">
        <div class="mt-4">
          <RouterView />
        </div>
      </div>
    </div>

  </div>
</template>

