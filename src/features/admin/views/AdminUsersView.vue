<template>
  <AdminLayout>
    <div class="space-y-6">
      <!-- Page Header -->
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 class="text-2xl sm:text-3xl font-bold text-admin-fg">User Management</h1>
          <p class="mt-2 text-sm text-admin-subtle">{{ $t('admin.manageUsers') }}</p>
        </div>
        <button
          @click="openCreateUser"
          class="px-4 py-2 bg-admin-accent text-admin-accent-fg rounded-lg hover:bg-admin-accent-hover font-medium transition-colors"
        >
          + Add User
        </button>
      </div>

      <!-- Filters -->
      <div class="bg-admin-surface border border-admin-line/10 rounded-lg p-4">
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div>
            <label class="block text-sm font-medium text-admin-muted">Search</label>
            <input
              v-model="filters.search"
              type="text"
              :placeholder="$t('admin.searchUsers')"
              @input="loadUsersData"
              class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg placeholder-admin-subtle rounded-md py-2 px-3 focus:ring-primary-400 focus:border-primary-400"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-admin-muted">Role</label>
            <select
              v-model="filters.role"
              @change="loadUsersData"
              class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg rounded-md py-2 px-3 focus:ring-primary-400 focus:border-primary-400"
            >
              <option value="">All Roles</option>
              <option value="BUYER">Buyer</option>
              <option value="REALTOR">Realtor</option>
              <option value="BANKER">Banker</option>
              <option value="SUPPLIER">Supplier</option>
              <option value="ADMIN">{{ $t('nav.admin') }}</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-admin-muted">Status</label>
            <select
              v-model="filters.status"
              @change="loadUsersData"
              class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg rounded-md py-2 px-3 focus:ring-primary-400 focus:border-primary-400"
            >
              <option value="">All</option>
              <option value="enabled">Enabled</option>
              <option value="disabled">Disabled</option>
            </select>
          </div>
          <div class="flex items-end">
            <button
              @click="clearFilters"
              class="w-full px-4 py-2 border border-admin-line/20 rounded-md text-sm font-medium text-admin-fg bg-admin-field/5 hover:bg-admin-accent-hover/20 hover:border-primary-400 transition-colors"
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      <!-- Users Table -->
      <div class="bg-admin-surface border border-admin-line/10 rounded-lg overflow-hidden">
        <div class="hidden lg:block overflow-x-auto">
          <table class="w-full min-w-[56rem] divide-y divide-admin-line/10">
          <thead class="bg-admin-raised">
            <tr>
              <th class="px-6 py-3 text-left text-xs font-medium text-admin-subtle uppercase tracking-wider">User</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-admin-subtle uppercase tracking-wider">Email</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-admin-subtle uppercase tracking-wider">Roles</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-admin-subtle uppercase tracking-wider">Organization</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-admin-subtle uppercase tracking-wider">Status</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-admin-subtle uppercase tracking-wider">Joined</th>
              <th class="px-6 py-3 text-right text-xs font-medium text-admin-subtle uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-admin-line/10">
            <template v-if="loading">
              <tr>
                <td colspan="7" class="px-6 py-12 text-center bg-admin-surface">
                  <div class="flex flex-col items-center">
                    <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-admin-line/15 mb-2"></div>
                    <span class="text-sm text-admin-subtle">{{ $t('admin.loadingUsers') }}</span>
                  </div>
                </td>
              </tr>
            </template>
            <template v-else-if="error">
              <tr>
                <td colspan="7" class="px-6 py-12 text-center text-sm text-admin-danger bg-admin-surface">
                  <div class="space-y-2">
                    <div class="font-semibold">{{ $t('admin.errorLoadingUsers') }}</div>
                    <div>{{ error }}</div>
                    <div class="text-xs text-admin-subtle mt-2">
                      Please check your browser console for more details.
                    </div>
                  </div>
                  <button @click="loadUsersData" class="mt-4 px-4 py-2 bg-admin-accent text-admin-accent-fg rounded-md hover:bg-admin-accent-hover transition-colors">
                    Retry
                  </button>
                </td>
              </tr>
            </template>
            <template v-else-if="!users || users.length === 0">
              <tr>
                <td colspan="7" class="px-6 py-12 text-center text-sm text-admin-subtle bg-admin-surface">
                  No users found
                </td>
              </tr>
            </template>
            <template v-else>
              <tr
                v-for="user in users"
                :key="user.id"
                class="bg-admin-surface hover:bg-admin-nav/10 transition-colors"
              >
                <td class="px-6 py-4 whitespace-nowrap">
                  <div class="flex items-center">
                    <div class="flex-shrink-0 h-10 w-10">
                      <div class="h-10 w-10 rounded-full bg-admin-field/20 flex items-center justify-center">
                        <span class="text-admin-fg font-medium text-sm">
                          {{ getUserInitials(user) }}
                        </span>
                      </div>
                    </div>
                    <div class="ml-4">
                      <div class="text-sm font-medium text-admin-fg">
                        {{ user.firstName }} {{ user.lastName }}
                      </div>
                      <div class="text-sm text-admin-subtle">{{ user.phoneNumber || 'N/A' }}</div>
                    </div>
                  </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                  <div class="text-sm text-admin-fg">{{ user.email }}</div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                  <div class="flex flex-wrap gap-1">
                    <span
                      v-for="role in user.roles"
                      :key="role"
                      class="px-2 py-1 text-xs font-medium bg-blue-500/30 text-blue-200 rounded"
                    >
                      {{ role }}
                    </span>
                  </div>
                </td>
                <td class="px-6 py-4 text-sm max-w-xs">
                  <template v-for="cell in [linkedOrganizationCell(user)]" :key="`org-cell-${user.id}`">
                    <template v-if="cell.kind === 'linked'">
                      <RouterLink
                        :to="{ name: 'OrganizationDetail', params: { id: cell.org.id } }"
                        class="font-medium text-admin-fg hover:text-primary-400 hover:underline"
                      >
                        {{ cell.org.name || 'Organization' }}
                      </RouterLink>
                      <div v-if="cell.typeLabel" class="text-xs text-admin-subtle mt-0.5">
                        {{ cell.typeLabel }}
                      </div>
                    </template>
                    <span v-else-if="cell.kind === 'missing'" class="text-amber-200/90">Not linked</span>
                    <span v-else class="text-admin-faint">—</span>
                  </template>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                  <span
                    :class="[
                      'px-2 py-1 text-xs font-medium rounded',
                      isUserActive(user) ? 'bg-green-500/30 text-admin-ok' : 'bg-red-500/30 text-admin-danger'
                    ]"
                  >
                    {{ getUserStatusText(user) }}
                  </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-admin-subtle">
                  {{ formatDate(user.createdAt) }}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <button
                    @click="viewUser(user)"
                    class="text-admin-fg hover:text-primary-400 mr-4 transition-colors"
                  >
                    View
                  </button>
                  <button
                    @click="editUser(user)"
                    class="text-blue-300 hover:text-primary-400 mr-4 transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    @click="toggleUserStatus(user)"
                    :class="isUserActive(user) ? 'text-admin-danger hover:text-primary-400' : 'text-admin-ok hover:text-primary-400'"
                  >
                    {{ isUserActive(user) ? 'Disable' : 'Enable' }}
                  </button>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
        </div>

        <!-- Mobile/tablet card list (below lg): the 8-column table is unreadable on a phone -->
        <div class="lg:hidden">
          <div v-if="loading" class="px-4 py-12 text-center">
            <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-admin-line/15 mb-2"></div>
            <div class="text-sm text-admin-subtle">{{ $t('admin.loadingUsers') }}</div>
          </div>
          <div v-else-if="error" class="px-4 py-10 text-center text-sm text-admin-danger space-y-3">
            <div class="font-semibold">{{ $t('admin.errorLoadingUsers') }}</div>
            <div>{{ error }}</div>
            <button @click="loadUsersData" class="px-4 py-2 bg-gold-400 text-primary-950 rounded-md text-sm font-medium">Retry</button>
          </div>
          <div v-else-if="!users || users.length === 0" class="px-4 py-12 text-center text-sm text-admin-subtle">
            No users found
          </div>
          <ul v-else class="divide-y divide-admin-line/10">
            <li v-for="user in users" :key="`m-${user.id}`" class="p-4 space-y-3">
              <div class="flex items-start justify-between gap-3">
                <div class="flex items-center gap-3 min-w-0">
                  <div class="h-10 w-10 shrink-0 rounded-full bg-admin-field/20 flex items-center justify-center">
                    <span class="text-admin-fg font-medium text-sm">{{ getUserInitials(user) }}</span>
                  </div>
                  <div class="min-w-0">
                    <div class="text-sm font-medium text-admin-fg truncate">{{ user.firstName }} {{ user.lastName }}</div>
                    <div class="text-xs text-admin-subtle truncate">{{ user.email }}</div>
                    <div v-if="user.phoneNumber" class="text-xs text-admin-faint">{{ user.phoneNumber }}</div>
                  </div>
                </div>
                <span
                  :class="[
                    'shrink-0 px-2 py-1 text-xs font-medium rounded',
                    isUserActive(user) ? 'bg-green-500/30 text-admin-ok' : 'bg-red-500/30 text-admin-danger'
                  ]"
                >
                  {{ getUserStatusText(user) }}
                </span>
              </div>

              <div class="flex flex-wrap gap-1.5">
                <span
                  v-for="role in user.roles"
                  :key="`m-${user.id}-${role}`"
                  class="px-2 py-0.5 text-xs font-medium bg-blue-500/30 text-blue-200 rounded"
                >
                  {{ role }}
                </span>
              </div>

              <div class="text-xs text-admin-subtle">
                <template v-for="cell in [linkedOrganizationCell(user)]" :key="`m-org-${user.id}`">
                  <template v-if="cell.kind === 'linked'">
                    <RouterLink
                      :to="{ name: 'OrganizationDetail', params: { id: cell.org.id } }"
                      class="font-medium text-admin-fg hover:text-primary-400 hover:underline"
                    >{{ cell.org.name || 'Organization' }}</RouterLink>
                    <span v-if="cell.typeLabel"> · {{ cell.typeLabel }}</span>
                  </template>
                  <span v-else-if="cell.kind === 'missing'" class="text-amber-200/90">Not linked</span>
                  <span v-else class="text-admin-faint">—</span>
                </template>
                <span class="text-admin-faint"> · {{ formatDate(user.createdAt) }}</span>
              </div>

              <div class="flex flex-wrap gap-2 pt-1 text-sm font-medium">
                <button @click="viewUser(user)" class="text-admin-fg hover:text-primary-400">View</button>
                <button @click="editUser(user)" class="text-blue-300 hover:text-primary-400">Edit</button>
                <button
                  @click="toggleUserStatus(user)"
                  :class="isUserActive(user) ? 'text-admin-danger hover:text-primary-400' : 'text-admin-ok hover:text-primary-400'"
                >{{ isUserActive(user) ? 'Disable' : 'Enable' }}</button>
              </div>
            </li>
          </ul>
        </div>

        <!-- Pagination -->
        <div v-if="totalPages > 1" class="bg-admin-raised px-6 py-4 border-t border-admin-line/10">
          <div class="flex items-center justify-between">
            <div class="text-sm text-admin-muted">
              Page {{ currentPage + 1 }} of {{ totalPages }}
            </div>
            <div class="flex space-x-2">
              <button
                @click="changePage(currentPage - 1)"
                :disabled="currentPage === 0"
                class="px-4 py-2 border border-admin-line/20 rounded-md text-sm font-medium text-admin-fg bg-admin-field/5 hover:bg-admin-accent-hover/20 hover:border-primary-400 disabled:opacity-50 transition-colors"
              >
                Previous
              </button>
              <button
                @click="changePage(currentPage + 1)"
                :disabled="currentPage >= totalPages - 1"
                class="px-4 py-2 border border-admin-line/20 rounded-md text-sm font-medium text-admin-fg bg-admin-field/5 hover:bg-admin-accent-hover/20 hover:border-primary-400 disabled:opacity-50 transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Create User Modal -->
      <div
        v-if="showCreateDialog"
        class="fixed inset-0 bg-admin-nav/70 overflow-y-auto h-full w-full z-50 flex items-start justify-center pt-20 pb-8"
        @click.self="closeCreateUser"
      >
        <div class="relative mx-auto p-5 border border-admin-line/10 w-full max-w-lg shadow-lg rounded-md bg-admin-surface text-admin-fg">
          <div class="mt-3">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-lg font-medium text-admin-fg">Create User</h3>
              <button
                @click="closeCreateUser"
                class="text-admin-subtle hover:text-primary-400 transition-colors"
              >
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form @submit.prevent="submitCreateUser" class="space-y-4">
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-medium text-admin-muted">First name *</label>
                  <input
                    v-model="createForm.firstName"
                    type="text"
                    required
                    class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg placeholder-admin-subtle rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
                    placeholder="First name"
                  />
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-muted">Last name *</label>
                  <input
                    v-model="createForm.lastName"
                    type="text"
                    required
                    class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg placeholder-admin-subtle rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
                    placeholder="Last name"
                  />
                </div>
              </div>
              <div>
                <label class="block text-sm font-medium text-admin-muted">Email *</label>
                <input
                  v-model="createForm.email"
                  type="email"
                  required
                  class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg placeholder-admin-subtle rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
                  placeholder="user@example.com"
                />
              </div>
              <div>
                <label class="block text-sm font-medium text-admin-muted">Password *</label>
                <input
                  v-model="createForm.password"
                  type="password"
                  required
                  minlength="8"
                  class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg placeholder-admin-subtle rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
                  placeholder="Min 8 chars, upper, lower, number"
                />
                <p class="mt-1 text-xs text-admin-subtle">At least 8 characters, one uppercase, one lowercase, one number</p>
              </div>
              <div>
                <label class="block text-sm font-medium text-admin-muted">Phone</label>
                <input
                  v-model="createForm.phoneNumber"
                  type="text"
                  class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg placeholder-admin-subtle rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
                  placeholder="Optional"
                />
              </div>
              <div>
                <label class="block text-sm font-medium text-admin-muted">Roles *</label>
                <div class="mt-2 flex flex-wrap gap-3">
                  <label
                    v-for="opt in roleOptions"
                    :key="opt.value"
                    class="inline-flex items-center cursor-pointer"
                  >
                    <input
                      v-model="createForm.roles"
                      type="checkbox"
                      :value="opt.value"
                      class="rounded border-admin-line/20 bg-admin-field/5 text-admin-accent-fg focus:ring-primary-400"
                    />
                    <span class="ml-2 text-sm text-admin-muted">{{ opt.label }}</span>
                  </label>
                </div>
                <p v-if="createError" class="mt-2 text-sm text-admin-danger">{{ createError }}</p>
              </div>

              <!-- Organization: list filtered by role — realtor → real estate, banker → bank, supplier → supplier -->
              <div v-if="showOrganizationSelect" class="space-y-2">
                <label class="block text-sm font-medium text-admin-muted">Organization</label>
                <p class="text-xs text-admin-subtle">
                  All organizations matching the selected role(s) are listed (any approval status), grouped by type.
                  Register a new one in
                  <RouterLink
                    to="/admin/organizations"
                    class="text-admin-fg hover:underline"
                    @click="closeCreateUser"
                  >
                    Organization management
                  </RouterLink>
                  , then reopen Add User to refresh.
                </p>
                <p v-if="organizationFilterSummary" class="text-xs text-admin-fg/90 font-medium">
                  {{ organizationFilterSummary }}
                </p>
                <select
                  v-model="createForm.organizationId"
                  class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
                >
                  <option value="">None (optional)</option>
                  <template v-for="group in organizationsGroupedForCreate" :key="group.type">
                    <optgroup :label="group.label">
                      <option v-for="org in group.orgs" :key="org.id" :value="org.id">
                        {{ organizationSelectLabel(org) }}
                      </option>
                    </optgroup>
                  </template>
                </select>
                <p v-if="organizationsForCreateSelect.length === 0" class="text-xs text-amber-200/90">
                  No organizations for this role filter yet. Add one in Organization management.
                </p>
              </div>
              <div class="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  @click="closeCreateUser"
                  class="px-4 py-2 border border-admin-line/20 rounded-md text-sm font-medium text-admin-fg bg-admin-field/5 hover:bg-admin-accent-hover/20 hover:border-primary-400 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  :disabled="createSubmitting"
                  class="px-4 py-2 bg-admin-accent text-admin-accent-fg rounded-md hover:bg-admin-accent-hover disabled:opacity-50 disabled:bg-admin-field/50 transition-colors"
                >
                  {{ createSubmitting ? 'Creating…' : 'Create User' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <!-- Edit User Modal -->
      <div
        v-if="showEditDialog"
        class="fixed inset-0 bg-admin-nav/70 overflow-y-auto h-full w-full z-50 flex items-start justify-center pt-20 pb-8"
        @click.self="closeEditUser"
      >
        <div class="relative mx-auto p-5 border border-admin-line/10 w-full max-w-lg shadow-lg rounded-md bg-admin-surface text-admin-fg">
          <div class="mt-3">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-lg font-medium text-admin-fg">Edit User</h3>
              <button
                type="button"
                @click="closeEditUser"
                class="text-admin-subtle hover:text-primary-400 transition-colors"
              >
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form @submit.prevent="submitEditUser" class="space-y-4">
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-medium text-admin-muted">First name *</label>
                  <input
                    v-model="editForm.firstName"
                    type="text"
                    required
                    class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg placeholder-admin-subtle rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
                  />
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-muted">Last name *</label>
                  <input
                    v-model="editForm.lastName"
                    type="text"
                    required
                    class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg placeholder-admin-subtle rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
                  />
                </div>
              </div>
              <div>
                <label class="block text-sm font-medium text-admin-muted">Email *</label>
                <input
                  v-model="editForm.email"
                  type="email"
                  required
                  class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg placeholder-admin-subtle rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
                />
              </div>
              <div>
                <label class="block text-sm font-medium text-admin-muted">Phone</label>
                <input
                  v-model="editForm.phoneNumber"
                  type="text"
                  class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg placeholder-admin-subtle rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
                  placeholder="Optional"
                />
              </div>
              <div>
                <label class="block text-sm font-medium text-admin-muted">Status *</label>
                <select
                  v-model="editForm.status"
                  required
                  class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
                >
                  <option v-for="s in userStatusOptions" :key="s" :value="s">{{ s.replace(/_/g, ' ') }}</option>
                </select>
              </div>
              <div>
                <label class="block text-sm font-medium text-admin-muted">Roles *</label>
                <div class="mt-2 flex flex-wrap gap-3">
                  <label
                    v-for="opt in roleOptions"
                    :key="`edit-${opt.value}`"
                    class="inline-flex items-center cursor-pointer"
                  >
                    <input
                      v-model="editForm.roles"
                      type="checkbox"
                      :value="opt.value"
                      class="rounded border-admin-line/20 bg-admin-field/5 text-admin-accent-fg focus:ring-primary-400"
                    />
                    <span class="ml-2 text-sm text-admin-muted">{{ opt.label }}</span>
                  </label>
                </div>
                <p class="mt-2 text-xs text-admin-subtle">
                  Saved roles apply to the account right away. JWT scopes for that user update after they sign in again
                  or when the client refreshes the access token.
                </p>
                <p v-if="editError" class="mt-2 text-sm text-admin-danger">{{ editError }}</p>
              </div>
              <div v-if="showOrganizationSelectEdit" class="space-y-2">
                <label class="block text-sm font-medium text-admin-muted">Organization</label>
                <p class="text-xs text-admin-subtle">
                  All organizations for the selected role(s) (any status). Manage orgs in
                  <RouterLink
                    to="/admin/organizations"
                    class="text-admin-fg hover:underline"
                    @click="closeEditUser"
                  >
                    Organization management
                  </RouterLink>
                  .
                </p>
                <p v-if="organizationFilterSummaryEdit" class="text-xs text-admin-fg/90 font-medium">
                  {{ organizationFilterSummaryEdit }}
                </p>
                <select
                  v-model="editForm.organizationId"
                  class="mt-1 block w-full border border-admin-line/20 bg-admin-field/5 text-admin-fg rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
                >
                  <option value="">None (optional)</option>
                  <template v-for="group in organizationsGroupedForEdit" :key="`edit-${group.type}`">
                    <optgroup :label="group.label">
                      <option v-for="org in group.orgs" :key="org.id" :value="org.id">
                        {{ organizationSelectLabel(org) }}
                      </option>
                    </optgroup>
                  </template>
                </select>
                <p v-if="organizationsForEditSelect.length === 0" class="text-xs text-amber-200/90">
                  No organizations for this role filter yet.
                </p>
              </div>
              <div class="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  @click="closeEditUser"
                  class="px-4 py-2 border border-admin-line/20 rounded-md text-sm font-medium text-admin-fg bg-admin-field/5 hover:bg-admin-accent-hover/20 hover:border-primary-400 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  :disabled="editSubmitting"
                  class="px-4 py-2 bg-admin-accent text-admin-accent-fg rounded-md hover:bg-admin-accent-hover disabled:opacity-50 disabled:bg-admin-field/50 transition-colors"
                >
                  {{ editSubmitting ? 'Saving…' : 'Save changes' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <!-- View User Modal -->
      <div
        v-if="showViewDialog"
        class="fixed inset-0 bg-admin-nav/70 overflow-y-auto h-full w-full z-50 flex items-start justify-center pt-20 pb-8"
        @click.self="showViewDialog = false"
      >
        <div class="relative mx-auto p-5 border border-admin-line/10 w-full max-w-2xl shadow-lg rounded-md bg-admin-surface text-admin-fg">
          <div class="mt-3">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-lg font-medium text-admin-fg">User Details</h3>
              <button
                @click="showViewDialog = false"
                class="text-admin-subtle hover:text-primary-400 transition-colors"
              >
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div v-if="viewingUser" class="space-y-4">
              <div class="flex items-center space-x-4 mb-4">
                <div class="h-16 w-16 rounded-full bg-admin-field/20 flex items-center justify-center">
                  <span class="text-admin-fg font-medium text-xl">
                    {{ getUserInitials(viewingUser) }}
                  </span>
                </div>
                <div>
                  <h4 class="text-lg font-semibold text-admin-fg">
                    {{ viewingUser.firstName }} {{ viewingUser.lastName }}
                  </h4>
                  <p class="text-sm text-admin-subtle">{{ viewingUser.email }}</p>
                </div>
              </div>
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">First Name</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingUser.firstName || 'N/A' }}</p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Last Name</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingUser.lastName || 'N/A' }}</p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Email</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingUser.email || 'N/A' }}</p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Phone</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingUser.phoneNumber || 'N/A' }}</p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Roles</label>
                  <div class="mt-1 flex flex-wrap gap-1">
                    <span
                      v-for="role in viewingUser.roles"
                      :key="role"
                      class="px-2 py-1 text-xs font-medium bg-blue-500/30 text-blue-200 rounded"
                    >
                      {{ role }}
                    </span>
                    <span v-if="!viewingUser.roles || viewingUser.roles.length === 0" class="text-sm text-admin-subtle">N/A</span>
                  </div>
                </div>
                <div v-if="userExpectsOrganizationLink(viewingUser.roles)" class="col-span-2">
                  <label class="block text-sm font-medium text-admin-subtle">Linked organization</label>
                  <template v-for="cell in [linkedOrganizationCell(viewingUser)]" :key="`view-org-${viewingUser.id}`">
                    <div v-if="cell.kind === 'linked'" class="mt-1">
                      <RouterLink
                        :to="{ name: 'OrganizationDetail', params: { id: cell.org.id } }"
                        class="text-sm font-medium text-admin-fg hover:text-primary-400 hover:underline"
                      >
                        {{ cell.org.name || 'Organization' }}
                      </RouterLink>
                      <p v-if="cell.typeLabel" class="text-xs text-admin-subtle mt-0.5">{{ cell.typeLabel }}</p>
                    </div>
                    <p v-else-if="cell.kind === 'missing'" class="mt-1 text-sm text-amber-200/90">Not linked</p>
                  </template>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Status</label>
                  <span
                    :class="[
                      'mt-1 inline-block px-2 py-1 text-xs font-medium rounded',
                      isUserActive(viewingUser) ? 'bg-green-500/30 text-admin-ok' : 'bg-red-500/30 text-admin-danger'
                    ]"
                  >
                    {{ getUserStatusText(viewingUser) }}
                  </span>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Enabled</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ viewingUser.enabled !== false ? 'Yes' : 'No' }}</p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-admin-subtle">Joined</label>
                  <p class="mt-1 text-sm text-admin-fg">{{ formatDate(viewingUser.createdAt) }}</p>
                </div>
              </div>
            </div>
            <div class="mt-6 flex justify-end">
              <button
                @click="showViewDialog = false"
                class="px-4 py-2 bg-admin-accent text-admin-accent-fg rounded-md hover:bg-admin-accent-hover transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </AdminLayout>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import AdminLayout from '../components/AdminLayout.vue'
import { useAdminUsers, useAdminOrganizations } from '../composables/useAdmin'

const { t } = useI18n()
const { users, loading, error, currentPage, totalPages, loadUsers, updateUser, createUser } = useAdminUsers()
const { organizations, loadOrganizations } = useAdminOrganizations()

/** Roles that are tied to a marketplace organization (real estate, bank, supplier). */
const ROLES_WITH_ORGANIZATION = new Set(['REALTOR', 'BANKER', 'SUPPLIER'])

const ORG_TYPE_LABEL_KEYS = {
  REAL_ESTATE_COMPANY: 'admin.typeRealEstate',
  BANK: 'nav.marketplaceBanks',
  SUPPLIER: 'nav.marketplaceSuppliers',
  CONTRACTOR: 'nav.marketplaceContractors',
  DEVELOPER: 'admin.typeDeveloper',
  INSURANCE: 'nav.marketplaceInsurance',
  FINISHING_CONTRACTOR: 'nav.marketplaceFinishingWork',
  MEDIA_COMPANY: 'admin.typeMediaCompany'
}

function organizationTypeLabel(type) {
  if (!type) return ''
  if (type === 'CONSULTANT_ARCHITECT') return t('nav.marketplaceConsultantsArchitects')
  return ORG_TYPE_LABEL_KEYS[type] ? t(ORG_TYPE_LABEL_KEYS[type]) : type
}

const organizationById = computed(() => {
  const map = new Map()
  for (const org of organizations.value || []) {
    if (org?.id != null) map.set(String(org.id), org)
  }
  return map
})

function userExpectsOrganizationLink(roles) {
  if (!Array.isArray(roles)) return false
  return roles.some((r) => ROLES_WITH_ORGANIZATION.has(r))
}

/**
 * @returns {{ kind: 'na' } | { kind: 'missing' } | { kind: 'linked', org: { id: string, name?: string }, typeLabel: string }}
 */
function linkedOrganizationCell(user) {
  if (!userExpectsOrganizationLink(user?.roles)) return { kind: 'na' }
  const id = user?.organizationId
  if (!id) return { kind: 'missing' }
  const org = organizationById.value.get(String(id))
  if (!org) {
    return {
      kind: 'linked',
      org: { id, name: 'Unknown organization' },
      typeLabel: ''
    }
  }
  return {
    kind: 'linked',
    org,
    typeLabel: organizationTypeLabel(org.type)
  }
}

const filters = ref({
  search: '',
  role: '',
  status: ''
})

const showViewDialog = ref(false)
const viewingUser = ref(null)

const showCreateDialog = ref(false)
const createSubmitting = ref(false)
const createError = ref('')
const createForm = ref({
  email: '',
  password: '',
  firstName: '',
  lastName: '',
  phoneNumber: '',
  roles: [],
  organizationId: ''
})

const ROLE_TO_ORG_TYPES = {
  REALTOR: ['REAL_ESTATE_COMPANY'],
  BANKER: ['BANK'],
  SUPPLIER: ['SUPPLIER']
}

const ORG_TYPES_IN_ORDER = ['REAL_ESTATE_COMPANY', 'BANK', 'SUPPLIER']

const userStatusOptions = ['ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION']

function orgTypesForRoles(roles) {
  const types = new Set()
  for (const role of roles || []) {
    const mapped = ROLE_TO_ORG_TYPES[role]
    if (mapped) mapped.forEach((t) => types.add(t))
  }
  return types
}

/** Admin can link users to any org of the right type (not only APPROVED). */
function filteredOrgsForRoles(roles) {
  const types = orgTypesForRoles(roles)
  if (types.size === 0) return []
  return (organizations.value || []).filter((org) => org?.type && types.has(org.type))
}

function groupedOrgsForRoles(roles) {
  const types = orgTypesForRoles(roles)
  const groups = []
  for (const type of ORG_TYPES_IN_ORDER) {
    if (!types.has(type)) continue
    const orgs = (organizations.value || []).filter((org) => org?.type === type)
    groups.push({
      type,
      label: organizationTypeLabel(type),
      orgs
    })
  }
  return groups
}

function organizationSelectLabel(org) {
  const name = org?.name || 'Organization'
  const st = org?.status
  if (st == null || st === '') return name
  return `${name} (${st})`
}

function organizationFilterSummaryForRoles(roles) {
  const r = roles || []
  const parts = []
  if (r.includes('REALTOR')) parts.push(`Realtor → ${organizationTypeLabel('REAL_ESTATE_COMPANY')}`)
  if (r.includes('BANKER')) parts.push(`Banker → ${organizationTypeLabel('BANK')}`)
  if (r.includes('SUPPLIER')) parts.push(`Supplier → ${organizationTypeLabel('SUPPLIER')}`)
  return parts.length ? `Showing: ${parts.join(' · ')}` : ''
}

const showOrganizationSelect = computed(() => {
  return createForm.value.roles.some((role) => ROLES_WITH_ORGANIZATION.has(role))
})

const organizationsForCreateSelect = computed(() =>
  filteredOrgsForRoles(createForm.value.roles)
)

const organizationsGroupedForCreate = computed(() =>
  groupedOrgsForRoles(createForm.value.roles)
)

const organizationFilterSummary = computed(() =>
  organizationFilterSummaryForRoles(createForm.value.roles)
)

const showEditDialog = ref(false)
const editingUserId = ref(null)
const editingUserSnapshot = ref(null)
const editSubmitting = ref(false)
const editError = ref('')
const editForm = ref({
  firstName: '',
  lastName: '',
  email: '',
  phoneNumber: '',
  roles: [],
  status: 'ACTIVE',
  organizationId: ''
})

const showOrganizationSelectEdit = computed(() =>
  (editForm.value.roles || []).some((role) => ROLES_WITH_ORGANIZATION.has(role))
)

const organizationsForEditSelect = computed(() =>
  filteredOrgsForRoles(editForm.value.roles)
)

const organizationsGroupedForEdit = computed(() =>
  groupedOrgsForRoles(editForm.value.roles)
)

const organizationFilterSummaryEdit = computed(() =>
  organizationFilterSummaryForRoles(editForm.value.roles)
)

function normalizeUserRoles(roles) {
  if (Array.isArray(roles)) return [...roles]
  if (roles && typeof roles === 'object') return Object.values(roles)
  return []
}

watch(
  () => [...(createForm.value.roles || [])],
  () => {
    const allowed = new Set(
      filteredOrgsForRoles(createForm.value.roles).map((o) => String(o.id))
    )
    const id = createForm.value.organizationId
    if (id && !allowed.has(String(id))) {
      createForm.value.organizationId = ''
    }
  }
)

watch(
  () => [...(editForm.value.roles || [])],
  () => {
    const allowed = new Set(
      filteredOrgsForRoles(editForm.value.roles).map((o) => String(o.id))
    )
    const id = editForm.value.organizationId
    if (id && !allowed.has(String(id))) {
      editForm.value.organizationId = ''
    }
  }
)

const roleOptions = [
  { value: 'BUYER', label: 'Buyer' },
  { value: 'REALTOR', label: 'Realtor' },
  { value: 'BANKER', label: 'Banker' },
  { value: 'SUPPLIER', label: 'Supplier' },
  { value: 'ADMIN', label: 'Admin' },
  // Reads the ledger only; granted by a super admin, like Admin.
  { value: 'FINANCE_ADMIN', label: 'Finance admin' }
]

const openCreateUser = async () => {
  createError.value = ''
  createForm.value = {
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    phoneNumber: '',
    roles: [],
    organizationId: ''
  }
  showCreateDialog.value = true
  
  if (!organizations.value || organizations.value.length === 0) {
    await loadOrganizations({ size: 1000 })
  }
}

const closeCreateUser = () => {
  showCreateDialog.value = false
  createError.value = ''
}

const submitCreateUser = async () => {
  if (!createForm.value.roles || createForm.value.roles.length === 0) {
    createError.value = 'Select at least one role.'
    return
  }
  createError.value = ''
  createSubmitting.value = true
  try {
    await createUser({
      email: createForm.value.email.trim(),
      password: createForm.value.password,
      firstName: createForm.value.firstName.trim(),
      lastName: createForm.value.lastName.trim(),
      phoneNumber: createForm.value.phoneNumber?.trim() || undefined,
      roles: createForm.value.roles,
      organizationId: createForm.value.organizationId || undefined
    })
    closeCreateUser()
    await loadUsersData()
  } catch (err) {
    const msg =
      err?.response?.data?.message || err?.message || err?.error || 'Failed to create user.'
    createError.value = typeof msg === 'string' ? msg : 'Failed to create user.'
  } finally {
    createSubmitting.value = false
  }
}

const loadUsersData = async () => {
  await loadUsers(filters.value, { size: 20 })
}

const clearFilters = () => {
  filters.value = { search: '', role: '', status: '' }
  currentPage.value = 0
  loadUsersData()
}

const changePage = (page) => {
  currentPage.value = page
  loadUsersData()
}

const getUserInitials = (user) => {
  return `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase() || 'U'
}

const formatDate = (dateString) => {
  if (!dateString) return 'N/A'
  return new Date(dateString).toLocaleDateString()
}

const viewUser = (user) => {
  viewingUser.value = user
  showViewDialog.value = true
}

function rolesIncludeOrgLinked(roles) {
  return (roles || []).some((r) => ROLES_WITH_ORGANIZATION.has(r))
}

const openEditUser = async (user) => {
  editError.value = ''
  editingUserId.value = user.id
  const roles = normalizeUserRoles(user.roles)
  const rawStatus = user.status || (user.enabled !== false ? 'ACTIVE' : 'INACTIVE')
  const status = userStatusOptions.includes(rawStatus) ? rawStatus : 'ACTIVE'
  const orgId = user.organizationId != null ? String(user.organizationId) : ''
  editingUserSnapshot.value = { organizationId: orgId || null }
  editForm.value = {
    firstName: user.firstName || '',
    lastName: user.lastName || '',
    email: user.email || '',
    phoneNumber: user.phoneNumber || '',
    roles,
    status,
    organizationId: orgId
  }
  showEditDialog.value = true
  if (!organizations.value || organizations.value.length === 0) {
    await loadOrganizations({ size: 1000 })
  }
}

const closeEditUser = () => {
  showEditDialog.value = false
  editingUserId.value = null
  editingUserSnapshot.value = null
  editError.value = ''
}

const submitEditUser = async () => {
  if (!editForm.value.roles || editForm.value.roles.length === 0) {
    editError.value = 'Select at least one role.'
    return
  }
  editError.value = ''
  editSubmitting.value = true
  try {
    const rolesNormalized = (editForm.value.roles || []).map((r) => String(r).toUpperCase())
    const payload = {
      firstName: editForm.value.firstName.trim(),
      lastName: editForm.value.lastName.trim(),
      email: editForm.value.email.trim(),
      phoneNumber: editForm.value.phoneNumber?.trim() || undefined,
      roles: rolesNormalized,
      status: editForm.value.status
    }
    if (showOrganizationSelectEdit.value) {
      if (editForm.value.organizationId) {
        payload.organizationId = editForm.value.organizationId
      } else {
        payload.clearOrganization = true
      }
    } else if (
      editingUserSnapshot.value?.organizationId &&
      !rolesIncludeOrgLinked(editForm.value.roles)
    ) {
      payload.clearOrganization = true
    }
    await updateUser(editingUserId.value, payload)
    closeEditUser()
    await loadUsersData()
  } catch (err) {
    const msg =
      err?.response?.data?.message || err?.message || err?.error || 'Failed to update user.'
    editError.value = typeof msg === 'string' ? msg : 'Failed to update user.'
  } finally {
    editSubmitting.value = false
  }
}

const editUser = (user) => {
  openEditUser(user)
}

const isUserActive = (user) => {
  return user.status === 'ACTIVE' || (user.enabled !== false && user.status !== 'INACTIVE' && user.status !== 'SUSPENDED')
}

const getUserStatusText = (user) => {
  if (user.status === 'ACTIVE') return 'Active'
  if (user.status === 'INACTIVE') return 'Inactive'
  if (user.status === 'SUSPENDED') return 'Suspended'
  if (user.status === 'PENDING_VERIFICATION') return 'Pending'
  return user.enabled !== false ? 'Enabled' : 'Disabled'
}

const toggleUserStatus = async (user) => {
  try {
    const newStatus = isUserActive(user) ? 'INACTIVE' : 'ACTIVE'
    await updateUser(user.id, { 
      enabled: !isUserActive(user),
      status: newStatus
    })
    await loadUsersData()
  } catch (err) {
    console.error('Failed to toggle user status:', err)
  }
}

onMounted(async () => {
  await Promise.all([loadUsersData(), loadOrganizations({})])
})
</script>
