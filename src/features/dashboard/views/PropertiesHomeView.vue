<template>
  <WorkspaceLayout active="propertiesHome">
    <div class="space-y-6" data-testid="properties-home">
      <WorkspaceNav active="propertiesHome" :title="$t('workspace.items.propertiesHomeLabel')" :subtitle="$t('workspace.props.subtitle')">
        <template #aside>
          <router-link v-if="(agent || organization) && !readOnly" to="/workspace/properties/new" class="btn btn-primary"><span class="material-icons" aria-hidden="true">add_home_work</span>{{ $t('property.submitProperty') }}</router-link>
        </template>
      </WorkspaceNav>

      <p v-if="error" class="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">{{ error }}</p>
      <div v-if="loading" class="h-40 animate-pulse rounded-2xl bg-white" data-testid="loading" />

      <template v-else>
        <!-- Not yet an agent or a company -->
        <section v-if="!agent && !organization" class="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center" data-testid="not-registered">
          <span class="material-icons !text-5xl text-gray-600" aria-hidden="true">add_business</span>
          <h2 class="mt-2 text-lg font-bold">{{ $t('dashboard.registerYourCompany') }}</h2>
          <p class="mt-1 text-sm text-gray-600">{{ $t('dashboard.registerCompanyDescription') }}</p>
          <div class="mt-4 flex flex-wrap justify-center gap-2">
            <router-link to="/workspace/register-company" class="btn btn-primary"><span class="material-icons" aria-hidden="true">add_business</span>{{ $t('dashboard.registerRealEstateCompany') }}</router-link>
            <router-link to="/workspace/register-agent" class="btn btn-outline"><span class="material-icons" aria-hidden="true">person_add</span>{{ $t('dashboard.registerAsAgentShort') }}</router-link>
          </div>
        </section>

        <template v-else>
          <!-- Counters -->
          <section class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" data-testid="property-stats">
            <button type="button" class="rounded-2xl border bg-white p-4 text-left sm:p-5" :class="propertyFilter === 'ALL' ? 'border-primary-300' : 'border-gray-200'" @click="propertyFilter = 'ALL'">
              <p class="text-xs font-medium text-gray-500">{{ $t('dashboard.companyProperties') }}</p>
              <p class="text-2xl font-extrabold" data-testid="stat-all">{{ properties.length }}</p>
            </button>
            <button type="button" class="rounded-2xl border bg-white p-4 text-left sm:p-5" :class="propertyFilter === 'AVAILABLE' ? 'border-primary-300' : 'border-gray-200'" @click="propertyFilter = 'AVAILABLE'">
              <p class="text-xs font-medium text-gray-500">{{ $t('workspace.props.available') }}</p>
              <p class="text-2xl font-extrabold text-green-700" data-testid="stat-available">{{ countBy('AVAILABLE') }}</p>
            </button>
            <button type="button" class="rounded-2xl border bg-white p-4 text-left sm:p-5" :class="propertyFilter === 'RESERVED' ? 'border-primary-300' : 'border-gray-200'" @click="propertyFilter = 'RESERVED'">
              <p class="text-xs font-medium text-gray-500">{{ $t('workspace.props.reserved') }}</p>
              <p class="text-2xl font-extrabold text-amber-700">{{ countBy('RESERVED') }}</p>
            </button>
            <button type="button" class="rounded-2xl border bg-white p-4 text-left sm:p-5" :class="propertyFilter === 'SOLD' ? 'border-primary-300' : 'border-gray-200'" @click="propertyFilter = 'SOLD'">
              <p class="text-xs font-medium text-gray-500">{{ $t('workspace.props.sold') }}</p>
              <p class="text-2xl font-extrabold text-gray-700">{{ countBy('SOLD') }}</p>
            </button>
          </section>

          <div class="grid gap-6 lg:grid-cols-2">
            <!-- Company -->
            <section v-if="organization" class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm" data-testid="company-card">
              <div class="flex items-start justify-between gap-3">
                <div class="flex items-center gap-2"><span class="material-icons text-primary-600" aria-hidden="true">business</span><h2 class="text-lg font-bold">{{ $t('dashboard.yourCompany') }}</h2></div>
                <button v-if="isSuperAgent && !readOnly" type="button" class="btn btn-outline btn-sm" data-testid="edit-company" @click="openEditOrganizationModal"><span class="material-icons" aria-hidden="true">edit</span>{{ $t('common.edit') }}</button>
              </div>
              <dl class="mt-3 space-y-2 text-sm">
                <div class="flex gap-3"><dt class="w-28 shrink-0 text-gray-500">{{ $t('dashboard.nameLabel') }}</dt><dd class="font-semibold">{{ organization.name }}</dd></div>
                <div class="flex gap-3"><dt class="w-28 shrink-0 text-gray-500">{{ $t('dashboard.statusLabel') }}</dt><dd><span class="rounded-full px-2 py-0.5 text-[11px] font-bold" :class="statusCls(organization.status)">{{ organization.status }}</span></dd></div>
                <div v-if="organization.email" class="flex gap-3"><dt class="w-28 shrink-0 text-gray-500">{{ $t('dashboard.emailLabel') }}</dt><dd>{{ organization.email }}</dd></div>
                <div v-if="organization.city" class="flex gap-3"><dt class="w-28 shrink-0 text-gray-500">{{ $t('property.city') }}</dt><dd>{{ organization.city }}</dd></div>
                <div v-if="hasSocialOnOrg(organization)" class="flex gap-3"><dt class="sr-only">{{ $t('organization.socialMedia') }}</dt><dd class="min-w-0 flex-1"><OrganizationSocialLinks compact :facebook-url="organization.facebookUrl" :instagram-url="organization.instagramUrl" :linkedin-url="organization.linkedinUrl" :twitter-url="organization.twitterUrl" :youtube-url="organization.youtubeUrl" /></dd></div>
              </dl>
              <div class="mt-4 flex flex-wrap gap-2">
                <router-link :to="companyPath(organization)" class="btn btn-outline btn-sm"><span class="material-icons" aria-hidden="true">open_in_new</span>{{ $t('exhibitor.viewPublic') }}</router-link>
                <router-link to="/workspace/company" class="btn btn-outline btn-sm"><span class="material-icons" aria-hidden="true">badge</span>{{ $t('workspace.companyProfile') }}</router-link>
              </div>
            </section>

            <!-- Agent -->
            <section class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm" data-testid="agent-card">
              <div class="flex items-center gap-2"><span class="material-icons text-green-600" aria-hidden="true">badge</span><h2 class="text-lg font-bold">{{ $t('dashboard.agentProfile') }}</h2></div>
              <dl class="mt-3 space-y-2 text-sm">
                <div class="flex gap-3"><dt class="w-28 shrink-0 text-gray-500">{{ $t('dashboard.nameLabel') }}</dt><dd class="font-semibold">{{ authStore.user?.firstName }} {{ authStore.user?.lastName }}</dd></div>
                <div class="flex gap-3"><dt class="w-28 shrink-0 text-gray-500">{{ $t('dashboard.emailLabel') }}</dt><dd>{{ authStore.user?.email }}</dd></div>
                <div v-if="agent" class="flex gap-3"><dt class="w-28 shrink-0 text-gray-500">{{ $t('dashboard.statusLabel') }}</dt><dd><span class="rounded-full px-2 py-0.5 text-[11px] font-bold" :class="statusCls(agent.status)">{{ agent.status }}</span></dd></div>
                <div v-if="agent?.licenseNumber" class="flex gap-3"><dt class="w-28 shrink-0 text-gray-500">{{ $t('dashboard.licenseLabel') }}</dt><dd>{{ agent.licenseNumber }}</dd></div>
                <div class="flex gap-3"><dt class="w-28 shrink-0 text-gray-500">{{ $t('dashboard.roleLabel') }}</dt><dd><span class="rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-bold text-primary-800">{{ isSuperAgent && !readOnly ? $t('dashboard.superAgent') : 'REALTOR' }}</span></dd></div>
              </dl>
              <div class="mt-4 flex flex-wrap gap-2">
                <router-link to="/workspace/messages" class="btn btn-primary btn-sm"><span class="material-icons" aria-hidden="true">chat</span>{{ $t('workspace.items.messagesLabel') }}</router-link>
                <router-link to="/workspace/properties/purchase-orders" class="btn btn-outline btn-sm"><span class="material-icons" aria-hidden="true">receipt_long</span>{{ $t('purchase.seller.dashboardLink') }}</router-link>
              </div>
            </section>
          </div>

          <!-- Sponsorship (super agents) -->
          <section v-if="organization && isSuperAgent" class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm" data-testid="sponsorship-card">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-center gap-2"><span class="material-icons text-gold-500" aria-hidden="true">star</span><h2 class="text-lg font-bold">{{ $t('dashboard.sponsorships') }}</h2></div>
              <button v-if="!readOnly" type="button" class="btn btn-secondary btn-sm" @click="showSponsorshipModal = true"><span class="material-icons" aria-hidden="true">add</span>{{ $t('dashboard.applyForSponsorship') }}</button>
            </div>
            <DataTable
              class="mt-3"
              tone="plain"
              :columns="sponsorshipColumns"
              :rows="sponsorshipApplications"
              :empty-text="$t('dashboard.noSponsorshipApplications')"
              :row-test-id="(r) => `sponsorship-${r.id}`"
              :searchable="false"
              storage-key="workspace-sponsorships"
            >
              <template #cell-sponsorshipName="{ row }"><span class="font-semibold text-gray-900">{{ row.sponsorshipName }}</span></template>
              <template #cell-startDate="{ row }">{{ formatDate(row.startDate) }}</template>
              <template #cell-endDate="{ row }">{{ formatDate(row.endDate) }}</template>
              <template #cell-status="{ row }"><span class="rounded-full px-2 py-0.5 text-[11px] font-bold" :class="statusCls(row.status)">{{ row.status }}</span></template>
              <template #cell-rejectionReason="{ row }"><span v-if="row.rejectionReason" class="text-red-700">{{ row.rejectionReason }}</span><span v-else>—</span></template>
              <template #cell-actions="{ row }">
                <button v-if="row.status === 'PENDING' && !readOnly" type="button" class="btn btn-danger btn-sm" :data-testid="`cancel-sponsorship-${row.id}`" @click="cancelApplication(row.id)">{{ $t('common.cancel') }}</button>
              </template>
            </DataTable>
          </section>

          <!-- Agents (super agents) -->
          <section v-if="organization && isSuperAgent" class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm" data-testid="agents-card">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-center gap-2"><span class="material-icons text-primary-600" aria-hidden="true">people</span><h2 class="text-lg font-bold">{{ $t('dashboard.agents') }} <span class="ml-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">{{ agents.length }}</span></h2></div>
              <router-link v-if="!readOnly" to="/workspace/agents/new" class="btn btn-primary btn-sm"><span class="material-icons" aria-hidden="true">person_add</span>{{ $t('dashboard.createAgent') }}</router-link>
            </div>
            <DataTable
              class="mt-3"
              tone="plain"
              :columns="agentColumns"
              :rows="agents"
              :loading="agentsLoading"
              :error="agentsError"
              :empty-text="$t('dashboard.noAgentsYet')"
              :row-test-id="(r) => `agent-${r.id}`"
              storage-key="workspace-agents"
            >
              <template #cell-name="{ row }">
                <div class="flex items-center gap-3">
                  <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-sm font-bold text-primary-700" aria-hidden="true">{{ agentInitials(row) }}</span>
                  <span class="min-w-0 truncate font-semibold text-gray-900">{{ agentName(row) }}</span>
                </div>
              </template>
              <template #cell-role="{ row }">
                <span v-if="row.isSuperAgent" class="rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-bold text-primary-800">{{ $t('dashboard.superAgent') }}</span>
                <span v-else>{{ tr('Agent') }}</span>
              </template>
              <template #cell-status="{ row }"><span class="rounded-full px-2 py-0.5 text-[11px] font-bold" :class="statusCls(row.status)">{{ row.status }}</span></template>
              <template #cell-actions="{ row }">
                <button v-if="!readOnly" type="button" class="btn btn-ghost btn-sm" :aria-label="$t('common.edit')" :data-testid="`edit-agent-${row.id}`" @click="editAgent(row)"><span class="material-icons" aria-hidden="true">edit</span></button>
              </template>
            </DataTable>
          </section>

          <!-- Properties -->
          <section class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm" data-testid="properties-card">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-center gap-2"><span class="material-icons text-primary-600" aria-hidden="true">home_work</span><h2 class="text-lg font-bold">{{ $t('dashboard.companyProperties') }}</h2></div>
            </div>
            <p v-if="propertiesLoading" class="mt-3 text-sm text-gray-500">{{ $t('dashboard.loadingProperties') }}</p>
            <!-- A failed request is not "no properties": say what the server answered. -->
            <p v-else-if="propertiesError" class="mt-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert" data-testid="properties-error">{{ propertiesError }}</p>
            <div v-else-if="properties.length === 0" class="mt-4 rounded-xl border border-dashed border-gray-300 p-8 text-center">
              <p class="font-semibold">{{ $t('dashboard.noPropertiesYet') }}</p>
              <p class="mt-1 text-sm text-gray-500">{{ $t('dashboard.clickSubmitProperty') }}</p>
              <router-link v-if="!readOnly" to="/workspace/properties/new" class="mt-3 inline-flex btn btn-primary"><span class="material-icons" aria-hidden="true">add</span>{{ $t('property.submitProperty') }}</router-link>
            </div>
            <!-- The shared table: its search is the only one. The status cards above narrow the list. -->
            <DataTable
              v-else
              class="mt-3"
              tone="plain"
              :columns="propertyColumns"
              :rows="filteredProperties"
              :empty-text="$t('workspace.props.noMatch')"
              :row-test-id="(r) => `property-${r.id}`"
              data-testid="properties-table"
            >
              <template #cell-title="{ row }"><span class="font-semibold text-gray-900">{{ row.title }}</span></template>
              <template #cell-price="{ row }"><span v-if="row.priceETB" class="font-semibold">{{ formatPrice(row.priceETB, 'ETB') }}</span><span v-if="row.priceUSD" class="block text-xs text-gray-500">{{ formatPrice(row.priceUSD, 'USD') }}</span></template>
              <template #cell-status="{ row }"><span class="rounded-full px-2 py-0.5 text-[11px] font-bold" :class="statusCls(row.status)">{{ row.status }}</span></template>
              <template #cell-actions="{ row }">
                <div class="flex justify-end gap-1">
                  <router-link :to="`/workspace/properties/${row.id}`" class="btn btn-ghost btn-sm" :aria-label="$t('seller.view')"><span class="material-icons" aria-hidden="true">visibility</span></router-link>
                  <template v-if="!readOnly">
                  <button type="button" class="btn btn-ghost btn-sm" :aria-label="$t('common.edit')" :data-testid="`edit-property-${row.id}`" @click="editProperty(row)"><span class="material-icons" aria-hidden="true">edit</span></button>
                  <button type="button" class="btn btn-ghost btn-sm text-red-600" :aria-label="$t('common.delete')" :data-testid="`delete-property-${row.id}`" @click="deleteProperty(row)"><span class="material-icons" aria-hidden="true">delete</span></button>
                  </template>
                </div>
              </template>
            </DataTable>
          </section>
        </template>
      </template>

      <!-- Edit Organization Modal -->
      <div
        v-if="showEditOrganizationModal"
        class="fixed inset-0 z-[1100] flex items-start justify-center overflow-y-auto bg-black/40 px-4 pb-12 pt-8"
        @click.self="showEditOrganizationModal = false"
      >
        <div
          class="relative w-full max-w-2xl rounded-2xl border border-gray-200 bg-white p-6 text-gray-900 shadow-xl"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dash-org-form-title"
          @click.stop
        >
          <div class="flex items-start justify-between gap-4 mb-4">
            <div class="flex items-center gap-2 min-w-0">
              <span class="material-icons text-gray-900 shrink-0">business</span>
              <h3 id="dash-org-form-title" class="text-lg font-semibold text-gray-900">{{ $t('dashboard.editOrganization') }}</h3>
            </div>
            <button
              type="button"
              class="shrink-0 rounded-md p-1 text-gray-500 transition-colors hover:text-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-400"
              @click="showEditOrganizationModal = false"
            >
              <span class="material-icons">close</span>
            </button>
          </div>
          <form @submit.prevent="updateOrganization" class="space-y-4">
            <div class="flex flex-wrap gap-2 border-b border-gray-200 pb-3" role="tablist">
              <button
                type="button"
                role="tab"
                :aria-selected="organizationFormTab === 'profile'"
                class="rounded-md px-3 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-primary-400"
                :class="
                  organizationFormTab === 'profile'
                    ? 'border border-primary-200 bg-primary-50 text-primary-800'
                    : 'border border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-900'
                "
                @click="organizationFormTab = 'profile'"
              >
                {{ $t('admin.orgFormTabProfile') }}
              </button>
              <button
                type="button"
                role="tab"
                :aria-selected="organizationFormTab === 'contact'"
                class="rounded-md px-3 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-primary-400"
                :class="
                  organizationFormTab === 'contact'
                    ? 'border border-primary-200 bg-primary-50 text-primary-800'
                    : 'border border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-900'
                "
                @click="organizationFormTab = 'contact'"
              >
                {{ $t('admin.orgFormTabContact') }}
              </button>
              <button
                type="button"
                role="tab"
                :aria-selected="organizationFormTab === 'online'"
                class="rounded-md px-3 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-primary-400"
                :class="
                  organizationFormTab === 'online'
                    ? 'border border-primary-200 bg-primary-50 text-primary-800'
                    : 'border border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-900'
                "
                @click="organizationFormTab = 'online'"
              >
                {{ $t('admin.orgFormTabOnline') }}
              </button>
            </div>

            <div v-show="organizationFormTab === 'profile'" class="space-y-4">
              <OrgDocumentReviewsSummary v-if="organization" :org="organization" />
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label for="dash-org-name" class="block text-sm font-medium text-gray-600">{{ $t('dashboard.nameLabel') }} *</label>
                  <input
                    id="dash-org-name"
                    v-model="organizationForm.name"
                    type="text"
                    required
                    class="mt-1 block w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
                  />
                </div>
                <div>
                  <label for="dash-org-reg" class="block text-sm font-medium text-gray-600">{{ $t('dashboard.registrationNumber') }}</label>
                  <input
                    id="dash-org-reg"
                    v-model="organizationForm.registrationNumber"
                    type="text"
                    class="mt-1 block w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
                  />
                </div>
              </div>
              <div class="grid grid-cols-1 gap-4 border-t border-gray-200 pt-4 sm:grid-cols-2">
                <div>
                  <label class="mb-1 block text-sm font-medium text-gray-500">{{ $t('dashboard.orgDocs.businessRegistration') }}</label>
                  <input
                    v-model="organizationForm.businessRegistrationNumber"
                    type="text"
                    :placeholder="$t('dashboard.orgDocs.registrationNumber')"
                    class="mb-1 block w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
                  />
                  <input
                    v-model="organizationForm.businessRegistration"
                    type="text"
                    :placeholder="$t('dashboard.orgDocs.documentUrl')"
                    class="block w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
                  />
                  <div class="mt-1 flex flex-wrap items-center gap-2">
                    <input
                      type="file"
                      accept=".pdf,image/*,.doc,.docx"
                      class="hidden"
                      :ref="(el) => { orgDocInputRefs.businessRegistration = el }"
                      @change="(ev) => onUploadOrgDocument(ev, 'BUSINESS_REGISTRATION', 'businessRegistration')"
                    />
                    <button
                      type="button"
                      :disabled="orgDocUploading.businessRegistration"
                      class="rounded border border-gray-300 px-2 py-1 text-sm text-gray-600 transition-colors hover:border-primary-500 hover:text-primary-700 disabled:opacity-50"
                      @click="orgDocInputRefs.businessRegistration?.click()"
                    >
                      {{ orgDocUploading.businessRegistration ? $t('dashboard.orgDocs.uploading') : $t('dashboard.orgDocs.upload') }}
                    </button>
                    <a
                      v-if="isDocumentUrl(organizationForm.businessRegistration)"
                      :href="mediaUrl(organizationForm.businessRegistration)"
                      target="_blank"
                      rel="noopener"
                      class="text-sm text-gray-900 hover:underline"
                      >{{ $t('dashboard.orgDocs.view') }}</a
                    >
                  </div>
                </div>
                <div>
                  <label class="mb-1 block text-sm font-medium text-gray-500">{{ $t('dashboard.orgDocs.license') }}</label>
                  <input
                    v-model="organizationForm.licenseNumber"
                    type="text"
                    :placeholder="$t('dashboard.orgDocs.licenseNumber')"
                    class="mb-1 block w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
                  />
                  <input
                    v-model="organizationForm.license"
                    type="text"
                    :placeholder="$t('dashboard.orgDocs.documentUrl')"
                    class="block w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
                  />
                  <div class="mt-1 flex flex-wrap items-center gap-2">
                    <input
                      type="file"
                      accept=".pdf,image/*,.doc,.docx"
                      class="hidden"
                      :ref="(el) => { orgDocInputRefs.license = el }"
                      @change="(ev) => onUploadOrgDocument(ev, 'LICENSE', 'license')"
                    />
                    <button
                      type="button"
                      :disabled="orgDocUploading.license"
                      class="rounded border border-gray-300 px-2 py-1 text-sm text-gray-600 transition-colors hover:border-primary-500 hover:text-primary-700 disabled:opacity-50"
                      @click="orgDocInputRefs.license?.click()"
                    >
                      {{ orgDocUploading.license ? $t('dashboard.orgDocs.uploading') : $t('dashboard.orgDocs.upload') }}
                    </button>
                    <a
                      v-if="isDocumentUrl(organizationForm.license)"
                      :href="mediaUrl(organizationForm.license)"
                      target="_blank"
                      rel="noopener"
                      class="text-sm text-gray-900 hover:underline"
                      >{{ $t('dashboard.orgDocs.view') }}</a
                    >
                  </div>
                </div>
                <div>
                  <label class="mb-1 block text-sm font-medium text-gray-500">{{ $t('dashboard.orgDocs.vatRegistration') }}</label>
                  <input
                    v-model="organizationForm.vatNumber"
                    type="text"
                    :placeholder="$t('dashboard.orgDocs.vatNumber')"
                    class="mb-1 block w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
                  />
                  <input
                    v-model="organizationForm.vatRegistration"
                    type="text"
                    :placeholder="$t('dashboard.orgDocs.documentUrl')"
                    class="block w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
                  />
                  <div class="mt-1 flex flex-wrap items-center gap-2">
                    <input
                      type="file"
                      accept=".pdf,image/*,.doc,.docx"
                      class="hidden"
                      :ref="(el) => { orgDocInputRefs.vatRegistration = el }"
                      @change="(ev) => onUploadOrgDocument(ev, 'VAT_REGISTRATION', 'vatRegistration')"
                    />
                    <button
                      type="button"
                      :disabled="orgDocUploading.vatRegistration"
                      class="rounded border border-gray-300 px-2 py-1 text-sm text-gray-600 transition-colors hover:border-primary-500 hover:text-primary-700 disabled:opacity-50"
                      @click="orgDocInputRefs.vatRegistration?.click()"
                    >
                      {{ orgDocUploading.vatRegistration ? $t('dashboard.orgDocs.uploading') : $t('dashboard.orgDocs.upload') }}
                    </button>
                    <a
                      v-if="isDocumentUrl(organizationForm.vatRegistration)"
                      :href="mediaUrl(organizationForm.vatRegistration)"
                      target="_blank"
                      rel="noopener"
                      class="text-sm text-gray-900 hover:underline"
                      >{{ $t('dashboard.orgDocs.view') }}</a
                    >
                  </div>
                </div>
                <div>
                  <label class="mb-1 block text-sm font-medium text-gray-500">{{ $t('dashboard.orgDocs.tinRegistration') }}</label>
                  <input
                    v-model="organizationForm.tinNumber"
                    type="text"
                    :readonly="tinLocked"
                    data-testid="org-tin-input"
                    :placeholder="$t('dashboard.orgDocs.tinNumber')"
                    class="mb-1 block w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
                  />
                  <!-- A verified company's TIN is not typed over: it changes with a request our team reviews. -->
                  <p v-if="tinLocked" class="mb-2 text-xs text-gray-500" data-testid="org-tin-locked">
                    {{ $tr('Your company is verified, so its TIN changes with a request our team reviews.') }}
                    <router-link to="/workspace/company" class="font-semibold text-primary-500 hover:underline">{{ $tr('Ask to change the TIN') }}</router-link>
                  </p>
                  <!-- The company's own record at the Ministry of Trade, read by the TIN typed above. -->
                  <EtradeCheck class="mb-2" :tin="organizationForm.tinNumber" applicable @apply="applyEtradeDetails" />
                  <input
                    v-model="organizationForm.tinRegistration"
                    type="text"
                    :placeholder="$t('dashboard.orgDocs.documentUrl')"
                    class="block w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
                  />
                  <div class="mt-1 flex flex-wrap items-center gap-2">
                    <input
                      type="file"
                      accept=".pdf,image/*,.doc,.docx"
                      class="hidden"
                      :ref="(el) => { orgDocInputRefs.tinRegistration = el }"
                      @change="(ev) => onUploadOrgDocument(ev, 'TIN_REGISTRATION', 'tinRegistration')"
                    />
                    <button
                      type="button"
                      :disabled="orgDocUploading.tinRegistration"
                      class="rounded border border-gray-300 px-2 py-1 text-sm text-gray-600 transition-colors hover:border-primary-500 hover:text-primary-700 disabled:opacity-50"
                      @click="orgDocInputRefs.tinRegistration?.click()"
                    >
                      {{ orgDocUploading.tinRegistration ? $t('dashboard.orgDocs.uploading') : $t('dashboard.orgDocs.upload') }}
                    </button>
                    <a
                      v-if="isDocumentUrl(organizationForm.tinRegistration)"
                      :href="mediaUrl(organizationForm.tinRegistration)"
                      target="_blank"
                      rel="noopener"
                      class="text-sm text-gray-900 hover:underline"
                      >{{ $t('dashboard.orgDocs.view') }}</a
                    >
                  </div>
                </div>
              </div>
              <div>
                <label for="dash-org-address" class="block text-sm font-medium text-gray-600">{{ $t('property.address') }}</label>
                <input
                  id="dash-org-address"
                  v-model="organizationForm.address"
                  type="text"
                  class="mt-1 block w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
                />
              </div>
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label for="dash-org-city" class="block text-sm font-medium text-gray-600">{{ $t('property.city') }}</label>
                  <input
                    id="dash-org-city"
                    v-model="organizationForm.city"
                    type="text"
                    class="mt-1 block w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
                  />
                </div>
                <div>
                  <label for="dash-org-country" class="block text-sm font-medium text-gray-600">{{ $t('property.country') }}</label>
                  <input
                    id="dash-org-country"
                    v-model="organizationForm.country"
                    type="text"
                    class="mt-1 block w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
                  />
                </div>
              </div>
              <div>
                <label class="mb-1 block text-sm font-medium text-gray-600">{{ $t('property.locationMap') }} / {{ $t('admin.pickLocation') }}</label>
                <OsmMapPicker
                  :model-value="
                    organizationForm.latitude != null && organizationForm.longitude != null
                      ? { lat: organizationForm.latitude, lng: organizationForm.longitude }
                      : null
                  "
                  @update:latitude="(v) => (organizationForm.latitude = v)"
                  @update:longitude="(v) => (organizationForm.longitude = v)"
                  height="240px"
                  :hint-text="$t('admin.pickLocationHint')"
                />
              </div>
            </div>

            <div v-show="organizationFormTab === 'contact'" class="space-y-4">
              <div class="space-y-2">
                <label class="block text-sm font-medium text-gray-600">{{ $t('auth.phoneNumber') }}</label>
                <div v-for="(phone, idx) in organizationForm.phoneNumbers" :key="idx" class="flex items-center gap-2">
                  <CountryCodePhoneInput
                    :country-code="phone.countryCode"
                    :number="phone.number"
                    :placeholder="$t('admin.orgPhonePlaceholder')"
                    class="min-w-0 flex-1"
                    @update:country-code="phone.countryCode = $event"
                    @update:number="phone.number = $event"
                  />
                  <button
                    v-if="organizationForm.phoneNumbers.length > 1"
                    type="button"
                    class="flex-shrink-0 rounded border border-gray-300 p-2 text-gray-500 transition-colors hover:border-red-400 hover:text-red-600"
                    :aria-label="$t('admin.removePhone')"
                    @click="organizationForm.phoneNumbers.splice(idx, 1)"
                  >
                    ×
                  </button>
                </div>
                <button
                  type="button"
                  class="text-sm text-gray-900 transition-colors hover:text-primary-700"
                  @click="organizationForm.phoneNumbers.push({ countryCode: DEFAULT_COUNTRY_CODE, number: '' })"
                >
                  + {{ $t('admin.addPhone') }}
                </button>
              </div>
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label for="dash-org-email" class="block text-sm font-medium text-gray-600">{{ $t('dashboard.emailLabel') }}</label>
                  <input
                    id="dash-org-email"
                    v-model="organizationForm.email"
                    type="email"
                    class="mt-1 block w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
                  />
                </div>
                <div>
                  <label for="dash-org-web" class="block text-sm font-medium text-gray-600">{{ $t('dashboard.website') }}</label>
                  <input
                    id="dash-org-web"
                    v-model="organizationForm.website"
                    type="url"
                    class="mt-1 block w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
                  />
                </div>
              </div>
            </div>

            <div v-show="organizationFormTab === 'online'" class="space-y-4">
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label for="dash-org-fb" class="block text-xs font-medium text-gray-500">{{ $t('organization.facebook') }}</label>
                  <input
                    id="dash-org-fb"
                    v-model="organizationForm.facebookUrl"
                    type="url"
                    placeholder="https://…"
                    class="mt-1 block w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
                  />
                </div>
                <div>
                  <label for="dash-org-ig" class="block text-xs font-medium text-gray-500">{{ $t('organization.instagram') }}</label>
                  <input
                    id="dash-org-ig"
                    v-model="organizationForm.instagramUrl"
                    type="url"
                    placeholder="https://…"
                    class="mt-1 block w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
                  />
                </div>
                <div>
                  <label for="dash-org-li" class="block text-xs font-medium text-gray-500">{{ $t('organization.linkedin') }}</label>
                  <input
                    id="dash-org-li"
                    v-model="organizationForm.linkedinUrl"
                    type="url"
                    placeholder="https://…"
                    class="mt-1 block w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
                  />
                </div>
                <div>
                  <label for="dash-org-tw" class="block text-xs font-medium text-gray-500">{{ $t('organization.twitter') }}</label>
                  <input
                    id="dash-org-tw"
                    v-model="organizationForm.twitterUrl"
                    type="url"
                    placeholder="https://…"
                    class="mt-1 block w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
                  />
                </div>
                <div class="sm:col-span-2">
                  <label for="dash-org-yt" class="block text-xs font-medium text-gray-500">{{ $t('organization.youtube') }}</label>
                  <input
                    id="dash-org-yt"
                    v-model="organizationForm.youtubeUrl"
                    type="url"
                    placeholder="https://…"
                    class="mt-1 block w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
                  />
                </div>
              </div>
              <div>
                <label for="dash-org-desc" class="block text-sm font-medium text-gray-600">{{ $t('property.description') }}</label>
                <textarea
                  id="dash-org-desc"
                  v-model="organizationForm.description"
                  rows="4"
                  class="mt-1 min-h-[100px] w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-400"
                />
              </div>
            </div>

            <div v-if="organizationFormError" class="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert" data-testid="organization-edit-error">
              {{ organizationFormError }}
            </div>
            <div class="flex flex-col justify-end gap-3 border-t border-gray-200 pt-4 sm:flex-row">
              <button
                type="button"
                class="btn btn-outline w-full sm:w-auto"
                @click="showEditOrganizationModal = false"
              >
                {{ $t('common.cancel') }}
              </button>
              <button
                type="submit"
                :disabled="organizationFormSaving"
                class="btn btn-primary w-full sm:w-auto"
              >
                <span class="material-icons mr-1" style="font-size: 18px">save</span>
                {{ organizationFormSaving ? $t('admin.saving') : $t('common.update') }}
              </button>
            </div>
          </form>
        </div>
      </div>


      <!-- Edit Agent Modal -->
      <div v-if="showEditAgentModal" class="fixed inset-0 z-[1100] flex items-start justify-center overflow-y-auto bg-black/40 px-4 pb-12 pt-8" @click.self="showEditAgentModal = false">
        <div class="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-6 shadow-xl" role="dialog" aria-modal="true">
          <div class="mb-4 flex items-center gap-2"><span class="material-icons text-green-600" aria-hidden="true">badge</span><h3 class="text-lg font-bold">{{ $t('dashboard.editAgent') }}</h3></div>
          <form class="space-y-4" @submit.prevent="updateAgent">
            <div>
              <label class="block text-sm font-medium text-gray-700">{{ $t('dashboard.agentName') }}</label>
              <input :value="editingAgent?.user ? `${editingAgent.user.firstName} ${editingAgent.user.lastName}` : ''" type="text" disabled class="mt-1 block w-full rounded-md border border-gray-300 bg-gray-50 px-3 py-2 text-gray-600" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">{{ $t('dashboard.emailLabel') }}</label>
              <input :value="editingAgent?.user?.email || ''" type="email" disabled class="mt-1 block w-full rounded-md border border-gray-300 bg-gray-50 px-3 py-2 text-gray-600" />
            </div>
            <div>
              <label for="agent-licence" class="block text-sm font-medium text-gray-700">{{ $t('dashboard.licenseNumber') }}</label>
              <input id="agent-licence" v-model="agentForm.licenseNumber" type="text" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
            </div>
            <div>
              <label for="agent-status" class="block text-sm font-medium text-gray-700">{{ $t('dashboard.statusLabel') }}</label>
              <select id="agent-status" v-model="agentForm.status" :disabled="editingAgent?.isSuperAgent" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2">
                <option value="ACTIVE">{{ $t('dashboard.active') }}</option>
                <option value="INACTIVE">{{ $t('dashboard.inactive') }}</option>
                <option value="SUSPENDED">{{ $t('dashboard.suspended') }}</option>
              </select>
              <p v-if="editingAgent?.isSuperAgent" class="mt-1 text-xs text-gray-500">{{ $t('dashboard.superAgentStatusCannotChange') }}</p>
            </div>
            <div>
              <label for="agent-notes" class="block text-sm font-medium text-gray-700">{{ $t('dashboard.notesLabel') }}</label>
              <textarea id="agent-notes" v-model="agentForm.notes" rows="3" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2"></textarea>
            </div>
            <p v-if="agentError" class="text-sm text-red-600" role="alert" data-testid="agent-edit-error">{{ agentError }}</p>
            <div class="flex flex-col justify-end gap-2 pt-2 sm:flex-row">
              <button type="button" class="btn btn-outline w-full sm:w-auto" @click="showEditAgentModal = false">{{ $t('common.cancel') }}</button>
              <button type="submit" class="btn btn-primary w-full sm:w-auto"><span class="material-icons" aria-hidden="true">save</span>{{ $t('common.update') }}</button>
            </div>
          </form>
        </div>
      </div>

      <!-- Edit Property Modal -->
    <div v-if="showEditPropertyModal" class="fixed inset-0 z-[1100] overflow-y-auto bg-black/40" @click.self="showEditPropertyModal = false">
      <div class="bg-white border border-gray-200 rounded-2xl m-4 sm:m-8 p-6 text-gray-900 shadow-xl" style="max-width: 700px; max-height: 90vh; overflow-y: auto; margin-left: auto; margin-right: auto;">
        <div class="flex items-center justify-between mb-6">
          <div class="flex items-center">
            <span class="material-icons text-gray-900 mr-2">home</span>
            <h3 class="text-xl font-semibold text-gray-900">{{ $t('property.editProperty') }}</h3>
          </div>
          <button
            type="button"
            @click="showEditPropertyModal = false"
            class="text-gray-500 hover:text-primary-700"
          >
            <span class="material-icons">close</span>
          </button>
        </div>
        <form @submit.prevent="updateProperty" class="space-y-4">
          <div>
            <label for="edit-title" class="block text-sm font-medium text-gray-500 mb-1">{{ $t('property.propertyTitle') }} *</label>
            <input
              id="edit-title"
              v-model="propertyForm.title"
              type="text"
              required
              class="block w-full border border-gray-300 bg-white text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
            />
          </div>
          <div>
            <label for="edit-description" class="block text-sm font-medium text-gray-500 mb-1">{{ $t('property.description') }}</label>
            <textarea
              id="edit-description"
              v-model="propertyForm.description"
              rows="3"
              class="block w-full border border-gray-300 bg-white text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
              style="min-height: 80px;"
            ></textarea>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="edit-type" class="block text-sm font-medium text-gray-500 mb-1">{{ $t('property.type') }} *</label>
              <select
                id="edit-type"
                v-model="propertyForm.type"
                required
                class="block w-full border border-gray-300 bg-white text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
              >
                <option value="">{{ $t('propertyTypes.selectType') }}</option>
                <option value="APARTMENT">{{ $t('propertyTypes.apartment') }}</option>
                <option value="HOUSE">{{ $t('propertyTypes.house') }}</option>
                <option value="VILLA">{{ $t('propertyTypes.villa') }}</option>
                <option value="CONDOMINIUM">{{ $t('propertyTypes.condominium') }}</option>
                <option value="TOWNHOUSE">{{ $t('propertyTypes.townhouse') }}</option>
                <option value="LAND">{{ $t('propertyTypes.land') }}</option>
                <option value="SHOP">Shop</option>
                <option value="COMMERCIAL">{{ $t('dashboard.commercial') }}</option>
              </select>
            </div>
          </div>
          
          <!-- Price Fields -->
          <div class="space-y-2">
            <label class="block text-sm font-medium text-gray-700">{{ $t('property.price') }} *</label>
            <p class="text-xs text-gray-500">{{ $t('dashboard.priceRequiredHint') }}</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label for="edit-priceETB" class="block text-xs font-medium text-gray-500 mb-1">{{ $t('dashboard.priceETBBirr') }}</label>
                <input
                  id="edit-priceETB"
                  v-model.number="propertyForm.priceETB"
                  type="number"
                  step="0.01"
                  min="0"
                  class="block w-full border border-gray-300 bg-white text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
                />
              </div>
              <div>
                <label for="edit-priceUSD" class="block text-xs font-medium text-gray-500 mb-1">{{ $t('dashboard.priceUSDDollar') }}</label>
                <input
                  id="edit-priceUSD"
                  v-model.number="propertyForm.priceUSD"
                  type="number"
                  step="0.01"
                  min="0"
                  class="block w-full border border-gray-300 bg-white text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
                />
              </div>
            </div>
            <p class="text-xs text-gray-500">{{ $t('dashboard.atLeastOnePriceRequired') }}</p>
          </div>
          <div class="border border-gray-200 rounded-lg p-4 space-y-3">
            <div class="flex items-center justify-between gap-3">
              <div>
                <h4 class="text-sm font-semibold text-gray-900">{{ $t('dashboard.creditOffers.title') }}</h4>
                <p class="text-xs text-gray-500">{{ $t('dashboard.creditOffers.hint') }}</p>
              </div>
              <button
                type="button"
                @click="addEditCreditOfferRow"
                :disabled="!approvedBanks.length"
                class="px-3 py-1.5 rounded-md border border-gray-300 text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {{ $t('dashboard.creditOffers.add') }}
              </button>
            </div>
            <p v-if="!approvedBanks.length" class="text-xs text-gray-900">
              {{ $t('dashboard.creditOffers.noBanks') }}
            </p>
            <div v-if="editExistingCreditOffers.length" class="space-y-2">
              <p class="text-xs font-medium text-gray-500">{{ $t('dashboard.creditOffers.existing') }}</p>
              <div
                v-for="offer in editExistingCreditOffers"
                :key="offer.id"
                class="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-md border border-gray-200 bg-white px-3 py-2"
              >
                <p class="text-sm text-gray-900">{{ getBankName(offer.bankId) }}</p>
                <p class="text-sm text-gray-600 sm:text-right">
                  {{ formatOfferCoverage(offer) != null ? `${formatOfferCoverage(offer)}%` : $t('dashboard.creditOffers.coverageNa') }}
                </p>
              </div>
            </div>
            <div
              v-for="(offer, index) in editNewCreditOffers"
              :key="`dashboard-edit-offer-${index}`"
              class="grid grid-cols-1 sm:grid-cols-[1fr_180px_auto] gap-3 items-end"
            >
              <div>
                <label class="block text-xs font-medium text-gray-500 mb-1">{{ $t('dashboard.creditOffers.bank') }}</label>
                <select
                  v-model="offer.bankId"
                  class="block w-full border border-gray-300 bg-white text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
                >
                  <option value="">{{ $t('dashboard.creditOffers.selectBank') }}</option>
                  <option v-for="bank in approvedBanks" :key="bank.id" :value="bank.id">
                    {{ bank.name }}
                  </option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-medium text-gray-500 mb-1">{{ $t('dashboard.creditOffers.coverage') }}</label>
                <input
                  v-model.number="offer.coveragePercentage"
                  type="number"
                  min="0.01"
                  max="100"
                  step="0.01"
                  class="block w-full border border-gray-300 bg-white text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
                />
              </div>
              <button
                type="button"
                @click="removeEditCreditOfferRow(index)"
                class="px-3 py-2 rounded-md border border-red-300 text-xs text-red-700 hover:bg-red-50"
              >
                {{ $t('common.remove') }}
              </button>
            </div>
          </div>
          <div>
            <label for="edit-address" class="block text-sm font-medium text-gray-500 mb-1">{{ $t('property.address') }} *</label>
            <input
              id="edit-address"
              v-model="propertyForm.address"
              type="text"
              required
              class="block w-full border border-gray-300 bg-white text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
            />
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="edit-city" class="block text-sm font-medium text-gray-500 mb-1">{{ $t('property.city') }} *</label>
              <input
                id="edit-city"
                v-model="propertyForm.city"
                type="text"
                required
                class="block w-full border border-gray-300 bg-white text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
              />
            </div>
            <div>
              <label for="edit-country" class="block text-sm font-medium text-gray-500 mb-1">{{ $t('property.country') }} *</label>
              <input
                id="edit-country"
                v-model="propertyForm.country"
                type="text"
                required
                class="block w-full border border-gray-300 bg-white text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
              />
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label for="edit-area" class="block text-sm font-medium text-gray-500 mb-1">{{ $t('dashboard.areaSqm') }} *</label>
              <input
                id="edit-area"
                v-model.number="propertyForm.area"
                type="number"
                step="0.01"
                min="0"
                class="block w-full border border-gray-300 bg-white text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
              />
            </div>
            <div v-if="hasRooms(propertyForm.type)">
              <label for="edit-bedrooms" class="block text-sm font-medium text-gray-500 mb-1">{{ $t('property.bedrooms') }}</label>
              <input
                id="edit-bedrooms"
                v-model.number="propertyForm.bedrooms"
                type="number"
                min="0"
                class="block w-full border border-gray-300 bg-white text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
              />
            </div>
            <div v-if="hasRooms(propertyForm.type)">
              <label for="edit-bathrooms" class="block text-sm font-medium text-gray-500 mb-1">{{ $t('property.bathrooms') }}</label>
              <input
                id="edit-bathrooms"
                v-model.number="propertyForm.bathrooms"
                type="number"
                min="0"
                class="block w-full border border-gray-300 bg-white text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
              />
            </div>
          </div>
          
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="edit-floorNumber" class="block text-sm font-medium text-gray-500 mb-1">{{ $t('dashboard.floorNumberLabel') }}</label>
              <input
                id="edit-floorNumber"
                v-model.number="propertyForm.floorNumber"
                type="number"
                min="0"
                class="block w-full border border-gray-300 bg-white text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
              />
            </div>
            <div>
              <label for="edit-totalFloors" class="block text-sm font-medium text-gray-500 mb-1">{{ $t('dashboard.totalFloorsLabel') }}</label>
              <input
                id="edit-totalFloors"
                v-model.number="propertyForm.totalFloors"
                type="number"
                min="0"
                class="block w-full border border-gray-300 bg-white text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
              />
            </div>
          </div>
          
          <div>
            <label for="edit-constructionPercentage" class="block text-sm font-medium text-gray-500 mb-1">{{ $t('dashboard.constructionPercentageLabel') }}</label>
            <input
              id="edit-constructionPercentage"
              v-model.number="propertyForm.constructionPercentage"
              type="number"
              min="0"
              max="100"
              class="block w-full border border-gray-300 bg-white text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
            />
          </div>
          
          <div v-if="hasRooms(propertyForm.type)" class="flex items-center">
            <input
              v-model="propertyForm.isFullyFurnished"
              type="checkbox"
              id="isFullyFurnished"
              class="h-4 w-4 rounded accent-primary-600"
            />
            <label for="isFullyFurnished" class="ml-2 text-sm text-gray-700">{{ $t('property.isFullyFurnished') }}</label>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="edit-constructionStatus" class="block text-sm font-medium text-gray-500 mb-1">{{ $t('property.constructionStatus') }} *</label>
              <select
                id="edit-constructionStatus"
                v-model="propertyForm.constructionStatus"
                required
                class="block w-full border border-gray-300 bg-white text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
              >
                <option value="">{{ $t('submitProperty.selectStatus') }}</option>
                <option value="COMPLETED">{{ $t('dashboard.completed') }}</option>
                <option value="UNDER_CONSTRUCTION">{{ $t('dashboard.underConstruction') }}</option>
                <option value="PLANNED">{{ $t('dashboard.planned') }}</option>
                <option value="READY_TO_MOVE">{{ $t('property.readyToMove') }}</option>
              </select>
            </div>
            <div>
              <label for="edit-category" class="block text-sm font-medium text-gray-500 mb-1">{{ $t('property.category') }}</label>
              <select
                id="edit-category"
                v-model="propertyForm.category"
                class="block w-full border border-gray-300 bg-white text-gray-900 rounded-md py-2 px-3 focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
              >
                <option value="">{{ $t('submitProperty.selectCategory') }}</option>
                <option value="FOR_SALE">{{ $t('property.forSale') }}</option>
                <option value="FOR_RENTAL">{{ $t('property.forRental') }}</option>
              </select>
            </div>
          </div>
          
          <!-- Image/Video Upload Section -->
          <div class="mt-4">
            <label class="block text-sm font-medium text-gray-700 mb-2">{{ $t('dashboard.photosVideos') }}</label>
            <div class="space-y-3">
              <!-- Existing Images -->
              <div v-if="editingProperty && editingProperty.images && editingProperty.images.length > 0" class="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
                <div v-for="image in editingProperty.images" :key="image.id" class="relative group">
                  <img v-if="!isVideoUrl(image.imageUrl)" :src="mediaUrl(image.imageUrl)" :alt="image.caption || $t('property.propertyImage')" class="w-full h-24 object-cover rounded border border-gray-300" />
                  <video v-else :src="mediaUrl(image.imageUrl)" class="w-full h-24 object-cover rounded border border-gray-300" muted playsinline></video>
                  <button
                    type="button"
                    @click="deletePropertyImage(editingProperty.id, image.id)"
                    class="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    style="width: 24px; height: 24px; display: flex; align-items: center; justify-content: center;"
                  >
                    <span class="material-icons" style="font-size: 16px;">close</span>
                  </button>
                  <div v-if="image.isPrimary" class="absolute bottom-1 left-1 bg-primary-600 text-white text-xs px-1 rounded">{{ $t('dashboard.primary') }}</div>
                </div>
              </div>
              
              <!-- File Upload -->
              <div class="border-2 border-dashed border-gray-300 rounded-lg p-4">
                <input
                  type="file"
                  ref="fileInput"
                  @change="handleFileSelect"
                  multiple
                  accept="image/*,video/*"
                  class="hidden"
                  id="property-file-upload"
                />
                <label for="property-file-upload" class="cursor-pointer flex flex-col items-center justify-center">
                  <span class="material-icons text-gray-500 mb-2" style="font-size: 48px;">cloud_upload</span>
                  <span class="text-sm text-gray-600 mb-1">{{ $t('dashboard.clickToUploadPhotosVideos') }}</span>
                  <span class="text-xs text-gray-500">{{ $t('dashboard.supportsFormats') }}</span>
                </label>
              </div>
              
              <!-- Selected Files Preview -->
              <div v-if="selectedFiles.length > 0" class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <div v-for="(file, index) in selectedFiles" :key="index" class="relative">
                  <div v-if="file.type.startsWith('image/')" class="relative">
                    <img :src="file.preview" :alt="file.name" class="w-full h-24 object-cover rounded border border-gray-300" />
                    <button
                      type="button"
                      @click="removeSelectedFile(index)"
                      class="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1"
                      style="width: 24px; height: 24px; display: flex; align-items: center; justify-content: center;"
                    >
                      <span class="material-icons" style="font-size: 16px;">close</span>
                    </button>
                  </div>
                  <div v-else class="relative bg-gray-100 rounded border border-gray-300 h-24 flex items-center justify-center">
                    <span class="material-icons text-gray-500">videocam</span>
                    <button
                      type="button"
                      @click="removeSelectedFile(index)"
                      class="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1"
                      style="width: 24px; height: 24px; display: flex; align-items: center; justify-content: center;"
                    >
                      <span class="material-icons" style="font-size: 16px;">close</span>
                    </button>
                  </div>
                  <p class="text-xs text-gray-600 mt-1 truncate">{{ file.name }}</p>
                </div>
              </div>
            </div>
          </div>
          <!-- Official documents: uploaded right away for admin review, listed in buyers' agreements. -->
          <PropertyDocumentsPanel v-if="editingProperty?.id" class="mt-6" :property-id="editingProperty.id" @changed="verificationPanel?.reload()" />
          <!-- Verification: what the title deed says, sent to our team with the documents above. -->
          <PropertyVerificationPanel v-if="editingProperty?.id" ref="verificationPanel" class="mt-6 border-t border-gray-100 pt-6" :property-id="editingProperty.id" />
          <!-- 360° tour: rooms and a hosted tour link, saved at once like the documents. -->
          <PropertyTourEditor v-if="editingProperty?.id" class="mt-6 border-t border-gray-100 pt-6" :property-id="editingProperty.id" />
        <p v-if="propertyError" class="text-sm text-red-600" role="alert" data-testid="property-edit-error">{{ propertyError }}</p>
        <div class="flex flex-col sm:flex-row justify-end gap-2 sm:gap-3 pt-4">
          <button
            type="button"
            @click="showEditPropertyModal = false"
            class="btn btn-outline w-full sm:w-auto"
          >
            {{ $t('common.cancel') }}
          </button>
          <button
            type="submit"
            class="btn btn-primary w-full sm:w-auto"
          >
            <span class="material-icons mr-1" style="font-size: 18px;">save</span>
            {{ $t('common.update') }}
          </button>
        </div>
        </form>
      </div>
    </div>

      <!-- Sponsorship Application Modal -->
      <div v-if="showSponsorshipModal" class="fixed inset-0 z-[1100] flex items-start justify-center overflow-y-auto bg-black/40 px-4 pb-12 pt-8" @click.self="showSponsorshipModal = false">
        <div class="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-6 shadow-xl" role="dialog" aria-modal="true">
          <div class="mb-4 flex items-center gap-2"><span class="material-icons text-gold-500" aria-hidden="true">star</span><h3 class="text-lg font-bold">{{ $t('dashboard.applyForSponsorship') }}</h3></div>
          <form class="space-y-4" @submit.prevent="submitSponsorshipApplication">
            <div>
              <label class="block text-sm font-medium text-gray-700">{{ $t('dashboard.sponsorshipPackage') }}</label>
              <select v-model="sponsorshipForm.sponsorshipId" required class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2">
                <option value="">{{ $t('dashboard.selectPackage') }}</option>
                <option v-for="sponsorship in availableSponsorships" :key="sponsorship.id" :value="sponsorship.id">{{ sponsorship.name }} ({{ sponsorship.type }}) — ETB {{ Number(sponsorship.basePrice).toLocaleString() }}</option>
              </select>
            </div>
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('dashboard.startDate') }}</label>
                <input v-model="sponsorshipForm.startDate" type="datetime-local" required class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700">{{ $t('dashboard.endDate') }}</label>
                <input v-model="sponsorshipForm.endDate" type="datetime-local" required class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
              </div>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">{{ $t('dashboard.notesOptional') }}</label>
              <textarea v-model="sponsorshipForm.notes" rows="3" class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2"></textarea>
            </div>
            <p v-if="sponsorshipError" class="text-sm text-red-600" role="alert" data-testid="sponsorship-apply-error">{{ sponsorshipError }}</p>
            <div class="flex flex-col justify-end gap-2 pt-2 sm:flex-row">
              <button type="button" class="btn btn-outline w-full sm:w-auto" @click="showSponsorshipModal = false">{{ $t('common.cancel') }}</button>
              <button type="submit" class="btn btn-primary w-full sm:w-auto">{{ $t('dashboard.apply') }}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </WorkspaceLayout>
</template>

<script setup>
import { fromInput } from '@/shared/utils/deviceTime'
import { companyPath } from '@/shared/publicPaths'
import { confirmDialog, notify } from '@/shared/dialogs'
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import PropertyDocumentsPanel from '@/features/property/components/PropertyDocumentsPanel.vue'
import EtradeCheck from '@/shared/components/EtradeCheck.vue'
import { companyTinApi } from '@/features/workspace/api/companyTin.api'
import PropertyVerificationPanel from '@/features/property/components/PropertyVerificationPanel.vue'
import PropertyTourEditor from '@/features/property/components/PropertyTourEditor.vue'
import { hasRooms, dropRoomFields } from '@/features/property/propertyTypes'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/features/auth'
import { useRouter } from 'vue-router'
import api, { mediaUrl } from '@/shared/api/client'
import CountryCodePhoneInput from '@/shared/components/CountryCodePhoneInput.vue'
import { OsmMapPicker } from '@/shared/components'
import OrganizationSocialLinks from '@/shared/components/OrganizationSocialLinks.vue'
import OrgDocumentReviewsSummary from '@/shared/components/OrgDocumentReviewsSummary.vue'
import { DEFAULT_COUNTRY_CODE } from '@/shared/data/countryCodes'
import { formatPrice as formatCurrencyPrice, isVideoUrl } from '@/shared/utils'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import WorkspaceNav from '@/features/workspace/components/WorkspaceNav.vue'
import DataTable from '@/shared/components/DataTable.vue'
import { tr, trf } from '@/i18n/autoText'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

/**
 * Properties and agents: the realtor's home inside the company portal. The company card,
 * agent list, property list and sponsorship applications, with the same edit dialogs the old
 * dashboard had, restyled for the portal.
 */
const verificationPanel = ref(null)
// eTrade's registration number, the licence valid today (or the first) and, when none is typed, the
// name are copied into the organization form; nothing is saved until the form is.
const applyEtradeDetails = (d) => {
  const form = organizationForm.value
  if (d.registrationNumber) form.businessRegistrationNumber = d.registrationNumber
  const licence = (d.businesses || []).find((b) => b.licenseStatus === 'ACTIVE') || (d.businesses || [])[0]
  if (licence?.licenseNumber) form.licenseNumber = licence.licenseNumber
  if (!(form.name || '').trim() && d.businessName) form.name = d.businessName
  form.tinNumber = d.tin
}
const { t } = useI18n()
const authStore = useAuthStore()
const router = useRouter()

const loading = ref(false)
const error = ref('')
const organization = ref(null)
// Whether the company's TIN is relied on (the server decides): then the box is read-only.
const tinLocked = ref(false)
watch(
  () => organization.value?.id,
  (id) => {
    tinLocked.value = false
    if (id) companyTinApi.status(id).then((t) => (tinLocked.value = !!t.locked)).catch(() => {})
  }
)
const agent = ref(null)
const agents = ref([])
const properties = ref([])
const agentsLoading = ref(false)
const agentsError = ref('')
const propertiesError = ref('')
const propertiesLoading = ref(false)
const isSuperAgent = ref(false)
// Waiting for the company admin's approval: the company is shown, nothing in it can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)
const availableSponsorships = ref([])
const sponsorshipApplications = ref([])
const showSponsorshipModal = ref(false)
const showEditOrganizationModal = ref(false)
const organizationFormTab = ref('profile')
const organizationFormSaving = ref(false)
const organizationFormError = ref('')
const showEditAgentModal = ref(false)
const showEditPropertyModal = ref(false)
const agentError = ref('')
const propertyError = ref('')
const sponsorshipError = ref('')
watch(showSponsorshipModal, (open) => { if (open) sponsorshipError.value = '' })
const editingAgent = ref(null)
const editingProperty = ref(null)
const sponsorshipForm = ref({
  sponsorshipId: '',
  startDate: '',
  endDate: '',
  notes: ''
})
const organizationForm = ref({
  name: '',
  registrationNumber: '',
  businessRegistration: '',
  license: '',
  vatRegistration: '',
  tinRegistration: '',
  businessRegistrationNumber: '',
  licenseNumber: '',
  vatNumber: '',
  tinNumber: '',
  address: '',
  city: '',
  country: '',
  latitude: null,
  longitude: null,
  phoneNumbers: [{ countryCode: DEFAULT_COUNTRY_CODE, number: '' }],
  email: '',
  website: '',
  facebookUrl: '',
  instagramUrl: '',
  linkedinUrl: '',
  twitterUrl: '',
  youtubeUrl: '',
  description: ''
})
const orgDocUploading = ref({ businessRegistration: false, license: false, vatRegistration: false, tinRegistration: false })
const orgDocInputRefs = { businessRegistration: null, license: null, vatRegistration: null, tinRegistration: null }
const agentForm = ref({
  licenseNumber: '',
  notes: '',
  status: 'ACTIVE'
})
const propertyForm = ref({
  title: '',
  description: '',
  type: '',
  priceETB: null,
  priceUSD: null,
  address: '',
  city: '',
  country: '',
  bedrooms: null,
  bathrooms: null,
  area: null,
  floorNumber: null,
  totalFloors: null,
  constructionStatus: '',
  category: '',
  constructionPercentage: null,
  isFullyFurnished: false
})
const selectedFiles = ref([])
const fileInput = ref(null)
const approvedBanks = ref([])
const editExistingCreditOffers = ref([])
const editNewCreditOffers = ref([])

const newEditCreditOffer = () => ({
  bankId: '',
  coveragePercentage: 80
})

const loadDashboardData = async () => {
  if (!authStore.hasRole('REALTOR')) {
    router.replace('/workspace')
    return
  }

  loading.value = true
  error.value = ''

  try {
    // First, try to get current agent profile
    try {
      const agentResponse = await api.get('/real-estate-agents/me')
      agent.value = agentResponse.data
      
      // Resolve org from agent, then GET full org (includes member-only fields such as document reviews)
      if (agent.value.organization) {
        organization.value = agent.value.organization
      } else if (agent.value.organizationId) {
        organization.value = { id: agent.value.organizationId }
      }
      if (organization.value?.id) {
        try {
          const fullOrg = await api.get(`/organizations/${organization.value.id}`)
          organization.value = fullOrg.data
        } catch (err) {
          console.error('Failed to load organization:', err)
        }
      }
      
      isSuperAgent.value = agent.value.isSuperAgent || false
      await loadApprovedBanks()
      
      // Load data based on role
      if (isSuperAgent.value) {
        // Super agent: load all agents, all organization properties, and sponsorships
        await Promise.all([
          loadAgents(),
          loadProperties(),
          loadSponsorships(),
          loadSponsorshipApplications()
        ])
      } else {
        // A regular agent sees the same company listings a super agent does. They
        // could already edit any of them — validateAgentCanManageProperty checks the
        // company, not the agent — so showing only their own was hiding work they are
        // responsible for rather than enforcing anything.
        await loadProperties()
      }
    } catch (err) {
      if (err.response?.status === 404) {
        // User is not registered as an agent yet
        agent.value = null
        organization.value = null
        isSuperAgent.value = false
        
        // Check if they're a super agent (have an organization)
        try {
          const orgResponse = await api.get('/organizations/my-company')
          organization.value = orgResponse.data
          isSuperAgent.value = true
          await loadApprovedBanks()
          await Promise.all([
            loadAgents(),
            loadProperties()
          ])
        } catch (orgErr) {
          // Not a super agent either
        }
      } else {
        throw err
      }
    }
  } catch (err) {
    error.value = err.response?.data?.message || 'Failed to load dashboard data'
  } finally {
    loading.value = false
  }
}

const loadAgents = async () => {
  if (!organization.value) return
  
  agentsLoading.value = true
  agentsError.value = ''
  try {
    const response = await api.get(`/real-estate-agents/organization/${organization.value.id}`)
    agents.value = response.data
  } catch (err) {
    agentsError.value = err?.response?.data?.message || tr('Could not load the agents.')
  } finally {
    agentsLoading.value = false
  }
}

// Every agent sees their whole organization's listings, not just the ones they
// created themselves. The endpoint takes no id — the backend resolves the company
// from the authenticated agent — so this is also the loader for a regular agent,
// who has no organization object of their own to pass.
const loadProperties = async () => {
  propertiesLoading.value = true
  propertiesError.value = ''
  try {
    const response = await api.get('/properties/my-organization')
    properties.value = Array.isArray(response.data) ? response.data : []
  } catch (err) {
    propertiesError.value = err?.response?.data?.message || tr('Could not load the properties.')
    properties.value = []
  } finally {
    propertiesLoading.value = false
  }
}

const loadApprovedBanks = async () => {
  try {
    const response = await api.get('/organizations', {
      params: {
        type: 'BANK',
        status: 'APPROVED'
      }
    })
    approvedBanks.value = Array.isArray(response.data) ? response.data : []
  } catch (err) {
    console.error('Failed to load banks:', err)
    approvedBanks.value = []
  }
}

const loadPropertyFinancingOffers = async (propertyId) => {
  if (!propertyId) {
    editExistingCreditOffers.value = []
    return
  }
  try {
    const response = await api.get(`/properties/${propertyId}/financing-offers`)
    editExistingCreditOffers.value = Array.isArray(response.data) ? response.data : []
  } catch (err) {
    console.error('Failed to load property financing offers:', err)
    editExistingCreditOffers.value = []
  }
}

const addEditCreditOfferRow = () => {
  editNewCreditOffers.value.push(newEditCreditOffer())
}

const removeEditCreditOfferRow = (index) => {
  editNewCreditOffers.value.splice(index, 1)
}

const getBankName = (bankId) => {
  if (!bankId) return t('dashboard.creditOffers.unknownBank')
  const match = approvedBanks.value.find((bank) => bank.id === bankId)
  return match?.name || t('dashboard.creditOffers.unknownBank')
}

const formatOfferCoverage = (offer) => {
  const ratio = offer?.specialLTVRatio ?? offer?.maxLoanToValueRatio
  if (ratio == null) return null
  return Number((Number(ratio) * 100).toFixed(2))
}

const validateEditCreditOffers = () => {
  const offers = editNewCreditOffers.value.map((offer) => ({
    bankId: (offer.bankId || '').trim(),
    coveragePercentage: Number(offer.coveragePercentage)
  }))

  if (!offers.length) {
    return { validOffers: [], validationError: '' }
  }

  const existingBankIds = new Set(
    editExistingCreditOffers.value
      .map((offer) => offer.bankId)
      .filter(Boolean)
      .map((bankId) => String(bankId))
  )
  const seenBanks = new Set()
  for (let i = 0; i < offers.length; i += 1) {
    const offer = offers[i]
    if (!offer.bankId) {
      return { validOffers: [], validationError: trf('Credit offer {{n}}: bank is required', { n: i + 1 }) }
    }
    if (!offer.coveragePercentage || offer.coveragePercentage <= 0 || offer.coveragePercentage > 100) {
      return { validOffers: [], validationError: trf('Credit offer {{n}}: coverage must be between 0 and 100', { n: i + 1 }) }
    }
    if (existingBankIds.has(offer.bankId)) {
      return { validOffers: [], validationError: trf('Credit offer {{n}}: selected bank already has an offer', { n: i + 1 }) }
    }
    if (seenBanks.has(offer.bankId)) {
      return { validOffers: [], validationError: trf('Credit offer {{n}}: duplicate bank selected', { n: i + 1 }) }
    }
    seenBanks.add(offer.bankId)
  }

  return { validOffers: offers, validationError: '' }
}

const loadSponsorships = async () => {
  try {
    const response = await api.get('/sponsorships/active')
    availableSponsorships.value = response.data
  } catch (err) {
    console.error('Failed to load sponsorships:', err)
  }
}

const loadSponsorshipApplications = async () => {
  if (!organization.value) return
  
  try {
    const response = await api.get('/sponsorships/applications/my-organization')
    sponsorshipApplications.value = response.data
  } catch (err) {
    console.error('Failed to load sponsorship applications:', err)
  }
}

const submitSponsorshipApplication = async () => {
  sponsorshipError.value = ''
  try {
    await api.post('/sponsorships/applications', {
      sponsorshipId: sponsorshipForm.value.sponsorshipId,
      startDate: fromInput(sponsorshipForm.value.startDate),
      endDate: fromInput(sponsorshipForm.value.endDate),
      notes: sponsorshipForm.value.notes || null
    })
    showSponsorshipModal.value = false
    sponsorshipForm.value = { sponsorshipId: '', startDate: '', endDate: '', notes: '' }
    await loadSponsorshipApplications()
  } catch (err) {
    sponsorshipError.value = err?.response?.data?.message || 'Failed to submit application'
  }
}

const cancelApplication = async (id) => {
  if (!await confirmDialog('Are you sure you want to cancel this application?')) return
  
  error.value = ''
  try {
    await api.put(`/sponsorships/applications/${id}/cancel`)
    await loadSponsorshipApplications()
  } catch (err) {
    error.value = err?.response?.data?.message || 'Failed to cancel application'
  }
}

const openEditOrganizationModal = async () => {
  if (!organization.value) return
  organizationFormError.value = ''
  organizationFormTab.value = 'profile'
  organizationForm.value = {
    name: organization.value.name || '',
    registrationNumber: organization.value.registrationNumber || '',
    businessRegistration: organization.value.businessRegistration || '',
    license: organization.value.license || '',
    vatRegistration: organization.value.vatRegistration || '',
    tinRegistration: organization.value.tinRegistration || '',
    businessRegistrationNumber: organization.value.businessRegistrationNumber || '',
    licenseNumber: organization.value.licenseNumber || '',
    vatNumber: organization.value.vatNumber || '',
    tinNumber: organization.value.tinNumber || '',
    address: organization.value.address || '',
    city: organization.value.city || '',
    country: organization.value.country || '',
    latitude: organization.value.latitude ?? null,
    longitude: organization.value.longitude ?? null,
    phoneNumbers: (organization.value.phoneNumbers && organization.value.phoneNumbers.length > 0)
      ? organization.value.phoneNumbers.map((p) => ({ countryCode: p.countryCode || DEFAULT_COUNTRY_CODE, number: p.number || '' }))
      : (organization.value.phoneNumber ? [{ countryCode: DEFAULT_COUNTRY_CODE, number: organization.value.phoneNumber.replace(/^\+\d+\s*/, '') }] : [{ countryCode: DEFAULT_COUNTRY_CODE, number: '' }]),
    email: organization.value.email || '',
    website: organization.value.website || '',
    facebookUrl: organization.value.facebookUrl || '',
    instagramUrl: organization.value.instagramUrl || '',
    linkedinUrl: organization.value.linkedinUrl || '',
    twitterUrl: organization.value.twitterUrl || '',
    youtubeUrl: organization.value.youtubeUrl || '',
    description: organization.value.description || ''
  }
  showEditOrganizationModal.value = true
  await nextTick()
  document.getElementById('dash-org-name')?.focus()
}

function hasSocialOnOrg(org) {
  if (!org) return false
  return ['facebookUrl', 'instagramUrl', 'linkedinUrl', 'twitterUrl', 'youtubeUrl'].some((k) =>
    String(org[k] || '').trim()
  )
}

function isDocumentUrl(value) {
  if (value == null || typeof value !== 'string') return false
  const v = value.trim()
  return v.startsWith('/api/') || v.startsWith('http://') || v.startsWith('https://')
}

const onUploadOrgDocument = async (ev, documentType, formKey) => {
  const file = ev.target?.files?.[0]
  if (!file || !organization.value?.id) {
    ev.target.value = ''
    return
  }
  orgDocUploading.value[formKey] = true
  organizationFormError.value = ''
  try {
    const formData = new FormData()
    formData.append('documentType', documentType)
    formData.append('file', file)
    const { data } = await api.post(`/organizations/${organization.value.id}/documents`, formData)
    organization.value = data
    organizationForm.value[formKey] = data[formKey] ?? ''
  } catch (err) {
    organizationFormError.value = err?.response?.data?.message || 'Failed to upload document'
  } finally {
    orgDocUploading.value[formKey] = false
    ev.target.value = ''
  }
}

const updateOrganization = async () => {
  if (!organization.value) return
  organizationFormError.value = ''
  organizationFormSaving.value = true
  try {
    const phoneNumbers = (organizationForm.value.phoneNumbers || [])
      .filter((p) => (p.number || '').trim())
      .map((p) => ({ countryCode: p.countryCode || DEFAULT_COUNTRY_CODE, number: (p.number || '').trim() }))
    const response = await api.put(`/organizations/${organization.value.id}`, {
      name: organizationForm.value.name,
      registrationNumber: organizationForm.value.registrationNumber || undefined,
      businessRegistration: organizationForm.value.businessRegistration || undefined,
      license: organizationForm.value.license || undefined,
      vatRegistration: organizationForm.value.vatRegistration || undefined,
      tinRegistration: organizationForm.value.tinRegistration || undefined,
      businessRegistrationNumber: organizationForm.value.businessRegistrationNumber || undefined,
      licenseNumber: organizationForm.value.licenseNumber || undefined,
      vatNumber: organizationForm.value.vatNumber || undefined,
      tinNumber: organizationForm.value.tinNumber || undefined,
      address: organizationForm.value.address || undefined,
      city: organizationForm.value.city || undefined,
      country: organizationForm.value.country || undefined,
      latitude: organizationForm.value.latitude ?? undefined,
      longitude: organizationForm.value.longitude ?? undefined,
      phoneNumbers: phoneNumbers.length ? phoneNumbers : [{ countryCode: DEFAULT_COUNTRY_CODE, number: '' }],
      email: organizationForm.value.email || undefined,
      website: organizationForm.value.website || undefined,
      facebookUrl: organizationForm.value.facebookUrl || undefined,
      instagramUrl: organizationForm.value.instagramUrl || undefined,
      linkedinUrl: organizationForm.value.linkedinUrl || undefined,
      twitterUrl: organizationForm.value.twitterUrl || undefined,
      youtubeUrl: organizationForm.value.youtubeUrl || undefined,
      description: organizationForm.value.description || undefined,
      type: organization.value.type
    })
    organization.value = response.data
    showEditOrganizationModal.value = false
    notify('Organization updated successfully')
  } catch (err) {
    organizationFormError.value = err.response?.data?.message || err.message || 'Failed to update organization'
  } finally {
    organizationFormSaving.value = false
  }
}

const editAgent = (agentData) => {
  editingAgent.value = agentData
  agentForm.value = {
    licenseNumber: agentData.licenseNumber || '',
    notes: agentData.notes || '',
    status: agentData.status || 'ACTIVE'
  }
  agentError.value = ''
  showEditAgentModal.value = true
}

const updateAgent = async () => {
  if (!editingAgent.value) return
  
  agentError.value = ''
  try {
    await api.put(`/real-estate-agents/${editingAgent.value.id}`, agentForm.value)
    await loadAgents()
    // The agent who is signed in may be the one edited: the card above shows its licence and status.
    const mine = agents.value.find((a) => a.id === agent.value?.id)
    if (mine) agent.value = { ...agent.value, licenseNumber: mine.licenseNumber, status: mine.status }
    showEditAgentModal.value = false
    editingAgent.value = null
    notify('Agent updated successfully')
  } catch (err) {
    agentError.value = err?.response?.data?.message || 'Failed to update agent'
  }
}

const editProperty = async (propertyData) => {
  if (!approvedBanks.value.length) {
    await loadApprovedBanks()
  }
  editingProperty.value = propertyData
  propertyForm.value = {
    title: propertyData.title || '',
    description: propertyData.description || '',
    type: propertyData.type || '',
    priceETB: propertyData.priceETB || null,
    priceUSD: propertyData.priceUSD || null,
    address: propertyData.address || '',
    city: propertyData.city || '',
    country: propertyData.country || '',
    bedrooms: propertyData.bedrooms || null,
    bathrooms: propertyData.bathrooms || null,
    area: propertyData.area || null,
    // Floor 0 is the ground floor (a shop's usual floor), not "no floor".
    floorNumber: propertyData.floorNumber ?? null,
    totalFloors: propertyData.totalFloors || null,
    constructionStatus: propertyData.constructionStatus || '',
    category: propertyData.category || '',
    constructionPercentage: propertyData.constructionPercentage || null,
    isFullyFurnished: propertyData.isFullyFurnished || false
  }
  editExistingCreditOffers.value = []
  editNewCreditOffers.value = []
  await loadPropertyFinancingOffers(propertyData.id)
  selectedFiles.value = []
  if (fileInput.value) {
    fileInput.value.value = ''
  }
  propertyError.value = ''
  showEditPropertyModal.value = true
}

const handleFileSelect = (event) => {
  const files = Array.from(event.target.files || [])
  propertyError.value = ''
  files.forEach(file => {
    if (file.size > 10 * 1024 * 1024) {
      propertyError.value = `File ${file.name} exceeds 10MB limit`
      return
    }
    
    const fileObj = {
      file: file,
      name: file.name,
      type: file.type,
      preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null
    }
    selectedFiles.value.push(fileObj)
  })
}

const removeSelectedFile = (index) => {
  if (selectedFiles.value[index].preview) {
    URL.revokeObjectURL(selectedFiles.value[index].preview)
  }
  selectedFiles.value.splice(index, 1)
}

const deleteProperty = async (property) => {
  if (!(await confirmDialog(trf('Delete the property "{{title}}"? Its pictures, documents, 360° tour and reviews are deleted with it.', { title: property.title })))) return
  try {
    await api.delete(`/properties/${property.id}`)
    await loadProperties()
  } catch (err) {
    notify(err?.response?.data?.message || 'Failed to delete property')
  }
}

const deletePropertyImage = async (propertyId, imageId) => {
  if (!await confirmDialog('Are you sure you want to delete this image?')) return
  
  propertyError.value = ''
  try {
    const res = await api.delete(`/properties/${propertyId}/images/${imageId}`)
    const updated = res?.data
    if (updated && editingProperty.value?.id === propertyId) {
      editingProperty.value = updated
    }
    await loadProperties()
    const inList = properties.value?.find(p => p.id === propertyId)
    if (inList && updated?.images) {
      inList.images = updated.images
    }
    notify('Image deleted successfully')
  } catch (err) {
    propertyError.value = err?.response?.data?.message || 'Failed to delete image'
  }
}

const updateProperty = async () => {
  if (!editingProperty.value) return
  
  propertyError.value = ''
  try {
    const { validOffers: validEditOffers, validationError } = validateEditCreditOffers()
    if (validationError) {
      propertyError.value = validationError
      return
    }

    // First update property details
    const payload = {
      title: propertyForm.value.title,
      description: propertyForm.value.description || null,
      type: propertyForm.value.type,
      priceETB: propertyForm.value.priceETB != null ? (typeof propertyForm.value.priceETB === 'number' ? propertyForm.value.priceETB : parseFloat(propertyForm.value.priceETB)) : null,
      priceUSD: propertyForm.value.priceUSD != null ? (typeof propertyForm.value.priceUSD === 'number' ? propertyForm.value.priceUSD : parseFloat(propertyForm.value.priceUSD)) : null,
      address: propertyForm.value.address,
      city: propertyForm.value.city,
      country: propertyForm.value.country,
      bedrooms: propertyForm.value.bedrooms != null ? (typeof propertyForm.value.bedrooms === 'number' ? propertyForm.value.bedrooms : parseInt(propertyForm.value.bedrooms)) : null,
      bathrooms: propertyForm.value.bathrooms != null ? (typeof propertyForm.value.bathrooms === 'number' ? propertyForm.value.bathrooms : parseInt(propertyForm.value.bathrooms)) : null,
      area: propertyForm.value.area != null ? (typeof propertyForm.value.area === 'number' ? propertyForm.value.area : parseFloat(propertyForm.value.area)) : null,
      floorNumber: propertyForm.value.floorNumber != null ? (typeof propertyForm.value.floorNumber === 'number' ? propertyForm.value.floorNumber : parseInt(propertyForm.value.floorNumber)) : null,
      totalFloors: propertyForm.value.totalFloors != null ? (typeof propertyForm.value.totalFloors === 'number' ? propertyForm.value.totalFloors : parseInt(propertyForm.value.totalFloors)) : null,
      constructionPercentage: propertyForm.value.constructionPercentage != null ? (typeof propertyForm.value.constructionPercentage === 'number' ? propertyForm.value.constructionPercentage : parseInt(propertyForm.value.constructionPercentage)) : null,
      isFullyFurnished: propertyForm.value.isFullyFurnished || false,
      realEstateCompanyId: organization.value.id,
      constructionStatus: propertyForm.value.constructionStatus,
      category: propertyForm.value.category || null
    }
    
    // Validate that at least one price is provided
    if (!payload.priceETB && !payload.priceUSD) {
      propertyError.value = 'Please provide at least one price (ETB or USD)'
      return
    }
    
    dropRoomFields(payload)
    await api.put(`/properties/${editingProperty.value.id}`, payload)
    
    // Then upload new files if any and use response so new images show
    if (selectedFiles.value.length > 0) {
      const formData = new FormData()
      selectedFiles.value.forEach(fileObj => {
        formData.append('files', fileObj.file)
      })
      
      // Do not set Content-Type: let the browser set multipart/form-data with boundary
      const uploadRes = await api.post(`/properties/${editingProperty.value.id}/images`, formData)
      const updatedWithImages = uploadRes?.data
      if (updatedWithImages?.images) {
        editingProperty.value = updatedWithImages
      }
    }

    let failedOffersCount = 0
    let failedOfferRows = []
    if (validEditOffers.length > 0) {
      const submittedOfferRows = [...editNewCreditOffers.value]
      const offerResults = await Promise.allSettled(
        validEditOffers.map((offer) =>
          api.post(
            `/properties/${editingProperty.value.id}/financing-offers`,
            { coveragePercentage: offer.coveragePercentage },
            { params: { bankId: offer.bankId } }
          )
        )
      )
      failedOfferRows = submittedOfferRows.filter((_, index) => offerResults[index]?.status === 'rejected')
      failedOffersCount = failedOfferRows.length
    }
    
    await loadProperties()
    if (failedOffersCount > 0) {
      // Partial failure: keep the dialog open so the message is seen. What was saved is
      // dropped from the pending state so a retry only re-sends the offers that failed.
      selectedFiles.value = []
      if (fileInput.value) {
        fileInput.value.value = ''
      }
      editNewCreditOffers.value = failedOfferRows
      await loadPropertyFinancingOffers(editingProperty.value.id)
      propertyError.value = trf('Property updated, but {{n}} credit offer(s) failed to save.', { n: failedOffersCount })
      return
    }
    showEditPropertyModal.value = false
    editingProperty.value = null
    editExistingCreditOffers.value = []
    editNewCreditOffers.value = []
    selectedFiles.value = []
    if (fileInput.value) {
      fileInput.value.value = ''
    }
    notify('Property updated successfully')
  } catch (err) {
    propertyError.value = err?.response?.data?.message || 'Failed to update property'
  }
}

const formatDate = (dateString) => {
  if (!dateString) return 'N/A'
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

const formatPrice = (price, currency = 'ETB') => {
  return formatCurrencyPrice(price, currency || 'ETB')
}

onMounted(() => {
  loadDashboardData()
})

// An agent's name comes with the agent; an older server sent none, so the email stands in.
const agentName = (a) => `${a.user?.firstName || ''} ${a.user?.lastName || ''}`.trim() || a.user?.email || tr('Agent')
const agentInitials = (a) => agentName(a).split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join('')
const agentColumns = computed(() => [
  { key: 'name', label: t('dashboard.nameLabel'), value: agentName },
  { key: 'email', label: t('dashboard.emailLabel'), value: (a) => a.user?.email },
  { key: 'phone', label: tr('Phone'), value: (a) => a.user?.phoneNumber },
  { key: 'license', label: t('dashboard.licenseLabel'), value: (a) => a.licenseNumber },
  { key: 'role', label: t('dashboard.roleLabel'), value: (a) => (a.isSuperAgent ? t('dashboard.superAgent') : tr('Agent')) },
  { key: 'status', label: t('dashboard.statusLabel') },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

// Dates sort as they are stored; the cells show them in the reader's form.
const sponsorshipColumns = computed(() => [
  { key: 'sponsorshipName', label: t('dashboard.sponsorshipPackage') },
  { key: 'startDate', label: t('dashboard.startDate'), nowrap: true },
  { key: 'endDate', label: t('dashboard.endDate'), nowrap: true },
  { key: 'status', label: t('dashboard.statusLabel') },
  { key: 'rejectionReason', label: t('dashboard.rejectionReasonLabel') },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false, searchable: false }
])

const propertyColumns = computed(() => [
  { key: 'title', label: t('property.propertyTitle') },
  { key: 'type', label: t('property.type') },
  { key: 'price', label: t('property.price'), value: (r) => Number(r.priceETB ?? r.priceUSD ?? 0) || null },
  { key: 'city', label: t('property.city') },
  { key: 'status', label: t('property.status') },
  { key: 'actions', label: tr('Actions'), align: 'right', sortable: false }
])

const propertyFilter = ref('ALL')
const filteredProperties = computed(() => {
  return properties.value.filter((p) => propertyFilter.value === 'ALL' || p.status === propertyFilter.value)
})
const countBy = (status) => properties.value.filter((p) => p.status === status).length
const statusCls = (s) => ({ AVAILABLE: 'bg-green-100 text-green-800', RESERVED: 'bg-amber-100 text-amber-800', SOLD: 'bg-gray-200 text-gray-700', ACTIVE: 'bg-green-100 text-green-800', INACTIVE: 'bg-gray-200 text-gray-700', SUSPENDED: 'bg-red-100 text-red-700', APPROVED: 'bg-green-100 text-green-800', PENDING_APPROVAL: 'bg-amber-100 text-amber-800', PENDING: 'bg-amber-100 text-amber-800', REJECTED: 'bg-red-100 text-red-700', CANCELLED: 'bg-gray-200 text-gray-700' }[s] || 'bg-gray-100 text-gray-700')
</script>