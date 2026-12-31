<template>
  <!-- One page for both sides of the order. The seller (and an admin) gets the seller's
       framing: its own sidebar entry, a way back to the orders it received, status text
       written for it and the buyer's details; the buyer keeps "My purchase orders". -->
  <!-- An admin stays in the admin portal; the workspace's menu is for the buyer and the seller. -->
  <component :is="auth.isAdmin ? AdminLayout : WorkspaceLayout" v-bind="auth.isAdmin ? {} : { active: sellerView ? 'purchaseOrdersReceived' : 'purchases' }">
    <div class="min-h-screen bg-gray-50 py-8">
      <div class="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <router-link :to="backTo.path" class="mb-4 inline-flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-primary-700" data-testid="back-link">
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" /></svg>
          {{ backTo.label }}
        </router-link>

        <div v-if="loading" class="py-20 text-center">
          <div class="mx-auto h-10 w-10 animate-spin rounded-full border-b-2 border-primary-600"></div>
        </div>

        <div v-else-if="error" class="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">{{ translate(error) }}</div>

        <template v-else-if="order">
          <!-- Success banner after creation -->
          <div v-if="justCreated" class="mb-6 flex items-start gap-3 rounded-2xl border border-green-200 bg-green-50 p-5" role="status">
            <svg class="mt-0.5 h-6 w-6 flex-shrink-0 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            <div>
              <p class="font-semibold text-green-800">{{ $t('purchase.success.title', { number: order.orderNumber }) }}</p>
              <p class="text-sm text-green-700">{{ $t('purchase.success.body') }}</p>
              <ul v-if="order.warnings?.length" class="mt-2 list-disc pl-5 text-xs text-amber-700">
                <li v-for="w in order.warnings" :key="w">{{ w }}</li>
              </ul>
            </div>
          </div>

          <div class="grid gap-6 lg:grid-cols-3">
            <div class="space-y-6 lg:col-span-2">
              <!-- Header -->
              <section class="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                <div class="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ order.orderNumber }}</p>
                    <h1 class="mt-1 text-2xl font-bold text-gray-900">{{ order.property.title }}</h1>
                    <p class="text-sm text-gray-500">{{ [order.property.unitNumber, order.property.city].filter(Boolean).join(' · ') }}</p>
                  </div>
                  <div class="flex flex-col items-end gap-2">
                    <PurchaseOrderStatusBadge :status="order.status" />
                    <span class="rounded-full px-2.5 py-0.5 text-xs font-semibold" :class="order.purchaseType === 'BANK_FINANCED' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'">
                      {{ $t(`purchase.types.${order.purchaseType}`) }}
                    </span>
                  </div>
                </div>
                <p class="mt-4 text-sm text-gray-700" data-testid="status-help">{{ $t(`${sellerView ? 'purchase.seller.statusHelp' : 'purchase.statusHelp'}.${order.status}`) }}</p>
                <p v-if="sellerView" class="mt-1 text-xs text-gray-500">{{ $t('purchase.seller.placed', { date: formatDate(order.createdAt) }) }}</p>
                <p v-if="order.expiresAt && order.status === 'PENDING_SELLER_REVIEW'" class="mt-1 text-xs text-gray-500">{{ $t('purchase.expiresOn', { date: formatDate(order.expiresAt) }) }}</p>
              </section>

              <!-- Financing -->
              <section v-if="order.financing" class="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                <h2 class="mb-4 text-lg font-bold text-gray-900">{{ $t('purchase.financing.title') }}</h2>
                <dl class="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
                  <div><dt class="text-xs text-gray-500">{{ $t('purchase.financing.bank') }}</dt><dd class="font-semibold text-gray-900">{{ order.financing.bankName }}</dd></div>
                  <div><dt class="text-xs text-gray-500">{{ $t('purchase.financing.product') }}</dt><dd class="font-semibold text-gray-900">{{ order.financing.creditProductName }}</dd></div>
                  <div><dt class="text-xs text-gray-500">{{ $t('purchase.financing.status') }}</dt><dd class="font-semibold text-gray-900">{{ $t(`purchase.financingStatus.${order.financing.financingStatus}`) }}</dd></div>
                  <div><dt class="text-xs text-gray-500">{{ $t('purchase.financing.financedAmount') }}</dt><dd class="font-semibold text-gray-900">{{ money(order.financing.financedAmount) }}</dd></div>
                  <div><dt class="text-xs text-gray-500">{{ $t('purchase.financing.cashPortion') }}</dt><dd class="font-semibold text-gray-900">{{ money(order.financing.cashPortionAmount) }}</dd></div>
                  <div><dt class="text-xs text-gray-500">{{ $t('purchase.financing.coverage') }}</dt><dd class="font-semibold text-gray-900">{{ (order.financing.financingCoverageRatio * 100).toFixed(1) }}% · {{ $t(`purchase.financing.mode${order.financing.financingMode === 'MAXIMUM' ? 'Maximum' : 'Partial'}`) }}</dd></div>
                  <div><dt class="text-xs text-gray-500">{{ $t('purchase.financing.interestRate') }}</dt><dd class="font-semibold text-gray-900">{{ order.financing.appliedInterestRate }}%</dd></div>
                  <div><dt class="text-xs text-gray-500">{{ $t('purchase.financing.tenure') }}</dt><dd class="font-semibold text-gray-900">{{ order.financing.tenureMonths }} {{ $t('purchase.months') }}</dd></div>
                  <div><dt class="text-xs text-gray-500">{{ $t('purchase.financing.estimatedInstallment') }}</dt><dd class="font-semibold text-gray-900">{{ money(order.financing.estimatedMonthlyInstallment) }}</dd></div>
                </dl>

                <!-- Partial approval decision -->
                <div v-if="order.status === 'FINANCING_PARTIALLY_APPROVED'" class="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  <p class="font-semibold">{{ $t('purchase.partial.title') }}</p>
                  <p class="mt-1">{{ $t('purchase.partial.body', { approved: money(order.financing.approvedAmount), cash: money(order.financing.proposedCashPortionAmount) }) }}</p>
                  <div v-if="!readOnly" class="mt-3 flex flex-wrap gap-2">
                    <button type="button" class="rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700 disabled:opacity-50" :disabled="acting" @click="act(() => purchaseApi.acceptPartialApproval(order!.id))">{{ $t('purchase.partial.accept') }}</button>
                    <button type="button" class="rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50" :disabled="acting" @click="act(() => purchaseApi.convertToCash(order!.id))">{{ $t('purchase.actions.convertToCash') }}</button>
                  </div>
                </div>
                <div v-else-if="order.status === 'FINANCING_REJECTED'" class="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  <p class="font-semibold">{{ $t('purchase.rejectedFinancing.title') }}</p>
                  <p class="mt-1">{{ $t('purchase.rejectedFinancing.body') }}</p>
                  <div v-if="!readOnly" class="mt-3 flex flex-wrap items-end gap-2">
                    <!-- The new amount is asked in a pop-up; a failure is shown there. -->
                    <PopUpForm :label="$t('purchase.rejectedFinancing.reapply')" :title="$t('purchase.rejectedFinancing.reapply')" testid="reapply" size="sm" button-class="rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700 disabled:opacity-50" :disabled="acting" :closeable="!acting" @open="reapplyError = null" @close="reapplyError = null">
                      <template #default="{ close }">
                        <form class="space-y-3 text-sm" novalidate @submit.prevent="reapply(close)">
                          <div>
                            <label class="block text-xs font-medium text-gray-700" for="reapply-amount">{{ $t('purchase.rejectedFinancing.newAmount') }}</label>
                            <input id="reapply-amount" v-model.number="reapplyAmount" type="number" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900" :max="order.financing.financedAmount - 1" :min="order.financing.minFinanceableAmount" data-testid="reapply-amount" />
                          </div>
                          <button type="submit" class="rounded-lg bg-primary-600 px-4 py-2 text-xs font-semibold text-white hover:bg-primary-700 disabled:opacity-50" :disabled="acting || !reapplyAmount" data-testid="reapply-submit">{{ $t('purchase.rejectedFinancing.reapply') }}</button>
                          <p v-if="reapplyError" class="text-xs text-red-600" role="alert" data-testid="reapply-error">{{ reapplyError }}</p>
                        </form>
                      </template>
                    </PopUpForm>
                    <button type="button" class="rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50" :disabled="acting" @click="act(() => purchaseApi.convertToCash(order!.id))">{{ $t('purchase.actions.convertToCash') }}</button>
                  </div>
                </div>
              </section>

              <!-- A cancelled order says who cancelled and why. -->
              <section v-if="order.status === 'CANCELLED' && (order.cancelledBy || order.cancellationReason)" class="rounded-2xl border border-gray-200 bg-gray-50 p-5 text-sm" data-testid="cancelled-note">
                <p v-if="order.cancelledBy" class="font-semibold text-gray-900">{{ $t(`sales.cancelledBy.${order.cancelledBy}`) }}</p>
                <p v-if="order.cancellationReason" class="mt-1 whitespace-pre-line text-gray-700">{{ order.cancellationReason }}</p>
              </section>

              <!-- Money owed back on the deposit after the order closed -->
              <RefundCard
                v-if="depositRefundState || balanceRefundDue > 0"
                :state="depositRefundState ?? 'PENDING'"
                :refund-amount="depositRefundState ? (order.deposit!.refundAmount ?? (depositRefundState === 'FORFEITED' ? 0 : order.deposit!.amount)) : balanceRefundDue"
                :retained-amount="depositRefundState ? order.deposit!.retainedAmount : null"
                :currency="order.deposit?.currency || order.pricing.currency"
                :reference="depositRefundState ? order.deposit!.refundReference : null"
                :account="isSeller && !auth.isAdmin ? null : order.refundAccount"
                :can-set-account="isBuyer && !readOnly"
                :save-account="saveRefundAccount"
              />

              <!-- Reservation deposit -->
              <section v-if="order.deposit" class="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm" data-testid="deposit-card">
                <div class="mb-3 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 class="text-lg font-bold text-gray-900">{{ $t('purchase.deposit.title') }}</h2>
                    <p class="text-sm text-gray-500">{{ $t('purchase.deposit.subtitle', { provider: providerName }) }}</p>
                  </div>
                  <span class="rounded-full px-2.5 py-0.5 text-xs font-semibold" :class="depositClass(order.deposit.status)">{{ $t(`purchase.deposit.status.${order.deposit.status}`) }}</span>
                </div>
                <p class="text-2xl font-bold text-gray-900">{{ formatPrice(order.deposit.amount, order.deposit.currency) }}</p>
                <p v-if="order.deposit.baseAmount && order.deposit.exchangeRate" class="text-xs text-gray-600">
                  {{ $t('purchase.payment.conversion', { base: formatPrice(order.deposit.baseAmount, order.deposit.baseCurrency ?? 'ETB'), rate: order.deposit.exchangeRate }) }}
                </p>
                <p v-if="order.deposit.dueAt && (order.deposit.status === 'DUE' || order.deposit.status === 'FAILED')" class="text-xs text-gray-500">{{ $t('purchase.deposit.dueBy', { date: formatDate(order.deposit.dueAt) }) }}</p>
                <p v-if="order.deposit.paidAt" class="text-xs text-gray-500">{{ $t('purchase.deposit.paidOn', { date: formatDate(order.deposit.paidAt), method: order.deposit.paymentMethod || order.deposit.provider }) }}</p>

                <div v-if="depositOutcome" class="mt-3 rounded-xl p-3 text-sm" :class="depositOutcome === 'paid' ? 'bg-green-50 text-green-800' : depositOutcome === 'failed' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'" role="status">
                  {{ $t(`purchase.deposit.outcome.${depositOutcome}`) }}
                </div>
                <p v-if="order.deposit.failureReason && order.deposit.status === 'FAILED'" class="mt-2 text-xs text-red-600">{{ order.deposit.failureReason }}</p>
                <p v-if="depositError" class="mt-2 text-xs text-red-600" role="alert">{{ translate(depositError) }}</p>

                <div v-if="canPayDeposit" class="mt-4 space-y-2">
                  <p v-if="order.deposit.termsPending" class="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">{{ $t('purchase.deposit.signTermsFirst') }}</p>
                  <p v-else-if="!order.deposit.checkoutAvailable" class="rounded-lg bg-gray-50 p-3 text-xs text-gray-600">{{ $t('purchase.deposit.unavailable') }}</p>
                  <!-- A pending checkout resumes as started; otherwise the buyer can pick or change the method. -->
                  <div v-if="!order.deposit.termsPending && order.deposit.checkoutAvailable && order.deposit.status !== 'PENDING'" class="pb-2">
                    <p class="mb-2 text-sm font-medium text-gray-700">{{ $t('purchase.payment.chooseMethod') }}</p>
                    <DepositMethodPicker v-model="depositMethod" :methods="order.deposit.currency === 'USD' ? ['CARD'] : DEPOSIT_METHODS" name="order-deposit-method" :disabled="depositBusy" />
                  </div>
                  <button
                    v-if="!order.deposit.termsPending && order.deposit.checkoutAvailable"
                    type="button"
                    data-testid="pay-deposit"
                    class="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
                    :disabled="depositBusy || (order.deposit.status !== 'PENDING' && !depositMethod)"
                    @click="payDeposit"
                  >
                    <span v-if="depositBusy" class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span>
                    {{ order.deposit.status === 'PENDING' ? $t('purchase.deposit.resume') : order.deposit.status === 'FAILED' ? $t('purchase.deposit.retry') : $t('purchase.deposit.pay') }}
                  </button>
                  <button v-if="order.deposit.status === 'PENDING'" type="button" class="ml-2 text-xs font-semibold text-primary-700 hover:underline" :disabled="depositBusy" @click="checkDeposit">{{ $t('purchase.deposit.checkStatus') }}</button>
                  <p class="text-[11px] text-gray-500">{{ $t('purchase.deposit.securityNote') }}</p>
                </div>

                <!-- An admin may let the buyer off the deposit while it is unpaid. The reason is
                     written in a pop-up, where a refusal is shown too. -->
                <div v-if="canWaiveDeposit" class="mt-4 border-t border-gray-100 pt-4">
                  <PopUpForm :label="$tr('Waive the deposit')" :title="$tr('Waive the deposit')" testid="waive-deposit" size="md" button-class="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                    <template #default="{ close }">
                      <form novalidate @submit.prevent="waiveDeposit(close)">
                        <p class="text-sm text-gray-600">{{ $tr('The buyer will not have to pay the reservation deposit on this order. It is recorded in the ledger as waived, and cannot be undone here.') }}</p>
                        <label class="mt-3 block text-sm font-medium text-gray-800" for="waive-reason">{{ $tr('Why it is waived') }}</label>
                        <textarea id="waive-reason" v-model="waiveReason" rows="3" maxlength="2000" class="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900" data-testid="waive-reason" />
                        <p v-if="waiveError" class="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="waive-error">{{ waiveError }}</p>
                        <div class="mt-4 flex justify-end gap-2">
                          <button type="button" class="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700" :disabled="adminBusy" @click="close">{{ $t('common.cancel') }}</button>
                          <button type="submit" class="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60" :disabled="adminBusy || !waiveReason.trim()" data-testid="waive-submit">{{ $tr('Waive the deposit') }}</button>
                        </div>
                      </form>
                    </template>
                  </PopUpForm>
                </div>
              </section>

              <!-- Balance: price − deposit − loan, paid to the provider after acceptance -->
              <BalanceCard ref="balanceCard" :order-id="order.id" :is-buyer="isBuyer && !readOnly" :is-seller="isSeller && !readOnly" :closed="orderClosed" @changed="onBalance" />

              <!-- Official property documents (Annex A of the Promise to Purchase) -->
              <section class="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                <PropertyDocumentsList :documents="orderDocuments" :file-path="(id) => documentsApi.orderFilePath(order!.id, id)" />
              </section>

              <!-- Agreements -->
              <section class="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                <div class="mb-4 flex items-center justify-between">
                  <h2 class="text-lg font-bold text-gray-900">{{ $t('purchase.agreements.title') }}</h2>
                  <span v-if="order.pendingSignatures" class="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">{{ $t('purchase.agreements.pending', { count: order.pendingSignatures }) }}</span>
                </div>
                <ul class="divide-y divide-gray-200">
                  <li v-for="a in order.agreements" :key="a.id" class="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p class="text-sm font-semibold text-gray-900">{{ a.title }}</p>
                      <p class="text-xs text-gray-500">
                        {{ $t('purchase.agreement.version', { version: a.templateVersion }) }} · {{ a.providerName }}
                        <template v-if="a.buyerSignedAt"> · {{ $t('purchase.agreements.signedOn', { date: formatDate(a.buyerSignedAt), name: a.buyerSignatoryName }) }}</template>
                      </p>
                      <p class="mt-0.5 font-mono text-[10px] text-gray-500" :title="$t('purchase.agreements.fingerprint')">SHA-256 {{ a.contentHash.slice(0, 16) }}…</p>
                    </div>
                    <div class="flex items-center gap-2">
                      <span class="rounded-full px-2.5 py-0.5 text-xs font-semibold" :class="agreementClass(a.status)">{{ $t(`purchase.agreementStatus.${a.status}`) }}</span>
                      <!-- Waiting for the provider: an admin signs for it. -->
                      <button v-if="auth.isAdmin && a.status === 'PENDING_PROVIDER_SIGNATURE'" type="button" class="rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-700 disabled:opacity-60" :disabled="adminBusy" :data-testid="`countersign-${a.id}`" @click="countersign(a)">
                        {{ $tr('Countersign') }}
                      </button>
                      <button type="button" class="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50" @click="openAgreement(a)">
                        {{ a.status === 'PENDING_BUYER_SIGNATURE' ? $t('purchase.agreements.reviewAndSign') : $t('purchase.agreements.view') }}
                      </button>
                    </div>
                  </li>
                </ul>
                <p v-if="countersignError" class="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert" data-testid="countersign-error">{{ countersignError }}</p>
              </section>

              <!-- History -->
              <section class="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                <h2 class="mb-4 text-lg font-bold text-gray-900">{{ $t('purchase.history') }}</h2>
                <ol class="space-y-3">
                  <li v-for="(h, i) in [...order.statusHistory].reverse()" :key="i" class="flex gap-3 text-sm">
                    <span class="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full" :class="i === 0 ? 'bg-primary-600' : 'bg-gray-300'"></span>
                    <div>
                      <p class="font-medium text-gray-900">{{ $t(`purchase.status.${h.toStatus}`) }}</p>
                      <p class="text-xs text-gray-500">{{ formatDate(h.changedAt) }}<span v-if="h.notes"> · {{ h.notes }}</span></p>
                    </div>
                  </li>
                </ol>
              </section>
            </div>

            <!-- Sidebar -->
            <aside class="space-y-4 lg:col-span-1">
              <div class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <p class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('purchase.review.property') }}</p>
                <p class="mt-2 text-2xl font-bold text-gray-900">{{ money(order.pricing.listedPrice) }}</p>
                <p class="text-xs text-gray-500">{{ order.property.realEstateCompanyName }}</p>
                <router-link :to="propertyPath(order.property.id)" class="mt-3 inline-block text-sm font-semibold text-primary-700 hover:underline">{{ $t('purchase.viewProperty') }}</router-link>
              </div>
              <!-- The seller needs to know who is buying and how to reach them. -->
              <div v-if="sellerView" class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm" data-testid="buyer-card">
                <p class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('purchase.seller.buyer') }}</p>
                <p class="mt-2 text-base font-bold text-gray-900">{{ order.buyer.fullName || '—' }}</p>
                <a :href="`tel:${order.buyer.contactPhone}`" class="mt-1 block text-sm font-semibold text-primary-700 hover:underline">{{ order.buyer.contactPhone }}</a>
                <a v-if="order.buyer.contactEmail" :href="`mailto:${order.buyer.contactEmail}`" class="block break-all text-sm text-primary-700 hover:underline">{{ order.buyer.contactEmail }}</a>
                <p v-else class="text-sm text-gray-500">{{ $t('purchase.review.noEmail') }}</p>
                <template v-if="order.buyerMessage">
                  <p class="mt-4 text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('purchase.seller.message') }}</p>
                  <p class="mt-1 whitespace-pre-line text-sm text-gray-700">{{ order.buyerMessage }}</p>
                </template>
              </div>
              <div v-else class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <p class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('purchase.review.contact') }}</p>
                <p class="mt-2 text-sm font-semibold text-gray-900">{{ order.buyer.contactPhone }}</p>
                <p class="text-sm text-gray-600">{{ order.buyer.contactEmail || $t('purchase.review.noEmail') }}</p>
              </div>
              <div v-if="order.financing?.nextSteps?.length" class="rounded-2xl border border-blue-200 bg-blue-50 p-5 text-sm text-blue-900">
                <p class="font-semibold">{{ $t('purchase.nextSteps') }}</p>
                <ul class="mt-2 list-disc space-y-1 pl-5 text-xs">
                  <li v-for="s in order.financing.nextSteps" :key="s">{{ s }}</li>
                </ul>
              </div>
              <SellerOrderActions v-if="isSeller && !readOnly" :order="order" :balance-remaining="balanceRemaining" @updated="order = $event" />
              <!-- A finished sale is not cancelled; a problem with it goes to the platform. -->
              <DisputeCard
                v-if="order.status === 'COMPLETED' || order.disputeStatus"
                :status="order.disputeStatus"
                :reason="order.disputeReason"
                :opened-by="order.disputeOpenedBy"
                :resolution="order.disputeResolution"
                :can-open="!readOnly && order.status === 'COMPLETED' && (isBuyer || (isSeller && !auth.isAdmin))"
                :open="openDispute"
              />
              <button
                v-if="canCancel"
                type="button"
                class="w-full rounded-xl border border-red-300 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                :disabled="acting"
                data-testid="cancel-order"
                @click="cancelling = true"
              >
                {{ $t('purchase.actions.cancel') }}
              </button>
              <p v-if="actionError" class="text-xs text-red-600">{{ actionError }}</p>
            </aside>
          </div>
        </template>
      </div>

      <CancelOrderDialog
        v-if="cancelling && order"
        :load-preview="() => purchaseApi.cancellationPreview(order!.id)"
        :cancel="cancelWithReason"
        :currency="order.deposit?.currency || order.pricing.currency"
        :also-refunded="balancePaid"
        @close="cancelling = false"
      />

      <!-- Agreement modal -->
      <div v-if="activeAgreement" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" @click.self="closeAgreement">
        <div class="max-h-full w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl" role="dialog" aria-modal="true">
          <div class="mb-4 flex items-start justify-between">
            <h3 class="text-xl font-bold text-gray-900">{{ activeAgreement.title }}</h3>
            <button type="button" class="text-gray-500 hover:text-gray-600" :aria-label="$t('common.close')" @click="closeAgreement">
              <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>

          <div v-if="loadingAgreement" class="py-10 text-center"><div class="mx-auto h-8 w-8 animate-spin rounded-full border-b-2 border-primary-600"></div></div>

          <template v-else-if="activeAgreement.content">
            <AgreementReviewPanel
              v-if="activeAgreement.status === 'PENDING_BUYER_SIGNATURE'"
              :title="activeAgreement.title"
              :content="activeAgreement.content"
              :version="activeAgreement.templateVersion"
              :provider-name="activeAgreement.providerName"
              v-model:accepted="signing.accepted"
              v-model:signatory-name="signing.name"
              v-model:scrolled-to-end="signing.scrolled"
              :attempted="signing.attempted"
              :disabled="signing.busy"
            />
            <div v-else class="agreement-readonly max-h-[60vh] overflow-y-auto rounded-xl border border-gray-200 bg-gray-50 p-5 text-sm text-gray-800" v-html="renderMarkdown(activeAgreement.content)" />

            <div class="mt-4 rounded-lg bg-gray-50 p-3 text-xs text-gray-600">
              <p>{{ $t('purchase.agreements.fingerprint') }}: <span class="font-mono">{{ activeAgreement.contentHash }}</span></p>
              <p v-if="activeAgreement.buyerSignedAt">{{ $t('purchase.agreements.signedOn', { date: formatDate(activeAgreement.buyerSignedAt), name: activeAgreement.buyerSignatoryName }) }}</p>
              <p v-if="activeAgreement.providerSignedAt">{{ $t('purchase.agreements.providerSigned', { provider: activeAgreement.providerName, name: activeAgreement.providerSignatoryName, date: formatDate(activeAgreement.providerSignedAt) }) }}</p>
            </div>

            <p v-if="signing.error" class="mt-3 text-sm text-red-600" role="alert">{{ signing.error }}</p>

            <div v-if="activeAgreement.status === 'PENDING_BUYER_SIGNATURE'" class="mt-5 flex justify-end gap-3">
              <button type="button" class="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50" @click="closeAgreement">{{ $t('common.cancel') }}</button>
              <button v-if="!readOnly" type="button" class="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60" :disabled="signing.busy" @click="signActive">
                <span v-if="signing.busy" class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span>
                {{ $t('purchase.agreements.sign') }}
              </button>
            </div>
          </template>
        </div>
      </div>
    </div>
  </component>
</template>

<script setup lang="ts">
import { propertyPath } from '@/shared/publicPaths'
import WorkspaceLayout from '@/features/workspace/components/WorkspaceLayout.vue'
import AdminLayout from '@/features/admin/components/AdminLayout.vue'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useAuthStore } from '@/features/auth'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { formatPrice } from '@/shared/utils'
import { purchaseApi } from '../api/purchase.api'
import type { AgreementStatus, PurchaseAgreementResponse, PurchaseOrderResponse, PurchaseBalanceResponse } from '../api/purchase.types'
import { renderMarkdown } from '../utils/markdown'
import PurchaseOrderStatusBadge from '../components/PurchaseOrderStatusBadge.vue'
import SellerOrderActions from '../components/SellerOrderActions.vue'
import { isDepositReturn, useDepositCheckout } from '../composables/useDepositCheckout'
import type { DepositPaymentMethod, DepositStatus } from '../api/purchase.types'
import DepositMethodPicker from '../components/DepositMethodPicker.vue'
import PropertyDocumentsList from '../components/PropertyDocumentsList.vue'
import BalanceCard from '../components/BalanceCard.vue'
import { documentsApi, type PropertyDocument } from '@/features/property/api/documents.api'
import AgreementReviewPanel from '../components/AgreementReviewPanel.vue'
import CancelOrderDialog from '@/shared/components/sales/CancelOrderDialog.vue'
import RefundCard from '@/shared/components/sales/RefundCard.vue'
import DisputeCard from '@/shared/components/sales/DisputeCard.vue'
import PopUpForm from '@/shared/components/PopUpForm.vue'
import { confirmDialog } from '@/shared/dialogs'
import { tr } from '@/i18n/autoText'
import { pendingJoinRequest } from '@/features/workspace/pendingMembership'

const route = useRoute()
const { t, te, locale } = useI18n()

const order = ref<PurchaseOrderResponse | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)
const acting = ref(false)
const actionError = ref<string | null>(null)
const reapplyAmount = ref<number | null>(null)
const justCreated = computed(() => route.query.created === '1')

// ---- reservation deposit
const orderIdRef = computed(() => String(route.params.id))
const depositCheckout = useDepositCheckout(orderIdRef)
const depositBusy = depositCheckout.busy
const depositError = depositCheckout.error
const depositOutcome = depositCheckout.outcome
const providerName = computed(() => order.value?.agreements?.[0]?.providerName || 'the provider')
// Buyer-only controls stay hidden for the seller, the bank and admins who open the same page.
const auth = useAuthStore()
// Waiting for the company admin's approval: shown, nothing can be changed.
const readOnly = computed(() => !!pendingJoinRequest.value)
const isBuyer = computed(() => !!order.value && !!auth.user?.id && auth.user.id === order.value.buyer?.id)
const canPayDeposit = computed(() => {
  const d = order.value?.deposit
  return isBuyer.value && !readOnly.value && !!d && (d.status === 'DUE' || d.status === 'PENDING' || d.status === 'FAILED') && order.value!.status !== 'CANCELLED'
})
function depositClass(status: DepositStatus) {
  if (status === 'PAID' || status === 'WAIVED') return 'bg-green-100 text-green-700'
  if (status === 'FAILED' || status === 'REFUND_PENDING') return 'bg-red-100 text-red-700'
  if (status === 'PENDING') return 'bg-amber-100 text-amber-800'
  if (status === 'REFUNDED' || status === 'CANCELLED') return 'bg-gray-200 text-gray-700'
  return 'bg-blue-100 text-blue-700'
}
const orderDocuments = ref<PropertyDocument[]>([])
/** From the balance card; the seller cannot complete the sale while anything is left. */
const balanceRemaining = ref<number | null>(null)
/** Balance and fee payments already received; a cancellation sends them back in full. */
const balancePaid = ref(0)
/** Balance payments a closed order still has to send back. */
const balanceRefundDue = ref(0)
function onBalance(b: PurchaseBalanceResponse) {
  balanceRemaining.value = b.remaining + (b.fees?.remaining ?? 0)
  balancePaid.value = Number(b.paid || 0) + Number(b.fees?.paid || 0)
  balanceRefundDue.value = b.payments.filter((p) => p.status === 'REFUND_PENDING').reduce((sum, p) => sum + Number(p.amount), 0)
}
/**
 * The balance is read by its own card. Whatever replaces the order (accepted, turned into a cash
 * purchase, a smaller loan, a waived deposit) can change what is owed, so the card reads it again.
 */
const balanceCard = ref<{ reload?: () => Promise<void> } | null>(null)
watch(order, (now, before) => {
  if (now && before && now.id === before.id) balanceCard.value?.reload?.()
})
/** Cancelled, declined or expired: nothing more is owed on it. */
const orderClosed = computed(() => ['CANCELLED', 'REJECTED', 'EXPIRED'].includes(order.value?.status ?? ''))
const DEPOSIT_METHODS: DepositPaymentMethod[] = ['TELEBIRR', 'CBE_BIRR', 'MPESA', 'AWASH_BIRR', 'CARD']
const depositMethod = ref<DepositPaymentMethod | null>(null)
watch(
  () => [order.value?.deposit?.preferredMethod, order.value?.deposit?.currency] as const,
  ([m, currency]) => {
    if (!order.value?.deposit) return
    // The order's own choice wins; otherwise the method saved on the buyer's profile.
    const saved = auth.user?.preferredPaymentMethod
    const fallback = saved && (currency !== 'USD' || saved === 'CARD') ? saved : null
    if (!depositMethod.value) depositMethod.value = m ?? fallback
  },
  { immediate: true }
)
async function payDeposit() {
  await depositCheckout.pay(order.value?.deposit?.status === 'PENDING' ? null : depositMethod.value)
}
async function checkDeposit() {
  const deposit = await depositCheckout.confirmOnReturn()
  if (deposit && order.value) order.value = { ...order.value, deposit }
}

const OPEN = new Set(['PENDING_SELLER_REVIEW', 'AWAITING_FINANCING', 'FINANCING_APPROVED', 'FINANCING_PARTIALLY_APPROVED', 'FINANCING_REJECTED', 'AWAITING_PAYMENT'])
const canCancel = computed(() => isBuyer.value && !readOnly.value && order.value !== null && OPEN.has(order.value.status))
/** Realtors and agents see accept / reject / complete here, and platform admins may act on the seller's behalf; the backend checks both. */
/**
 * The seller is the company the ordered property belongs to, whatever kind of company it is.
 * Older responses carry no company id; then the role that lists properties decides, as before.
 */
const isSeller = computed(() => {
  if (!order.value || isBuyer.value) return false
  if (auth.isAdmin) return true
  const sellerCompany = order.value.property?.realEstateCompanyId
  const mine = auth.user?.organizationId
  if (sellerCompany && mine) return sellerCompany === mine
  return auth.hasRole('REALTOR')
})
/**
 * Whose page this is. Decided by the order once it is loaded; until then by the address, so a
 * seller arriving from the orders it received never sees the buyer's menu flash by.
 */
const sellerView = computed(() => (order.value ? isSeller.value : route.name === 'SellerPurchaseOrderDetails'))
const backTo = computed(() => {
  if (!sellerView.value) return { path: '/workspace/purchases', label: t('purchase.myOrders') }
  // An admin has no "received" list of its own; it came from the admin order list.
  if (auth.isAdmin) return { path: '/admin/purchase-orders', label: t('purchase.seller.backToAll') }
  return { path: '/workspace/properties/purchase-orders', label: t('purchase.seller.title') }
})

function translate(message: string | null) {
  if (!message) return ''
  return te(message) ? t(message) : message
}
function money(value: number | null | undefined) {
  return formatPrice(value ?? 0, order.value?.pricing.currency ?? 'ETB')
}
function formatDate(value: string | null | undefined) {
  if (!value) return ''
  return new Date(value).toLocaleString(locale.value === 'am' ? 'am-ET' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })
}
function agreementClass(status: AgreementStatus) {
  return status === 'FULLY_SIGNED'
    ? 'bg-green-100 text-green-700'
    : status === 'VOID'
      ? 'bg-gray-200 text-gray-600'
      : 'bg-amber-100 text-amber-800'
}

/**
 * Back from the payment provider, the result is confirmed exactly once per visit. The address
 * keeps its `?deposit=return` afterwards, so without this the page confirmed, reloaded, saw the
 * marker again and confirmed again without end, blinking between the spinner and the order.
 */
let depositReturnHandled = false

/** `quiet` refreshes the order in place, without swapping the page for the loading spinner. */
async function load(quiet = false) {
  if (!quiet) loading.value = true
  error.value = null
  try {
    order.value = await purchaseApi.getById(String(route.params.id))
    // Documents are secondary: the order page still shows if they fail to load.
    documentsApi
      .forOrder(order.value.id)
      .then((docs) => (orderDocuments.value = docs))
      .catch(() => (orderDocuments.value = []))
    if (order.value.financing) reapplyAmount.value = Math.max(order.value.financing.minFinanceableAmount, Math.round(order.value.financing.financedAmount * 0.8))
  } catch (err: any) {
    error.value = err?.response?.status === 404 ? 'purchase.errors.orderNotFound' : (err?.response?.data?.message || 'purchase.errors.loadFailed')
  } finally {
    loading.value = false
  }
  // Back from the payment provider: confirm the result once, then refresh what the payment
  // changed (order status, agreements, balance) without blanking the page.
  if (order.value?.deposit && isDepositReturn(route.query) && !depositReturnHandled) {
    depositReturnHandled = true
    await checkDeposit()
    if (depositOutcome.value === 'paid') await load(true)
  }
}

async function act(fn: () => Promise<PurchaseOrderResponse>) {
  acting.value = true
  actionError.value = null
  try {
    order.value = await fn()
  } catch (err: any) {
    actionError.value = err?.response?.data?.message || t('purchase.errors.actionFailed')
  } finally {
    acting.value = false
  }
}

/** Re-applying for a smaller loan happens in a pop-up: it closes on success and keeps its own failure. */
const reapplyError = ref<string | null>(null)
async function reapply(close: () => void) {
  if (!order.value || !reapplyAmount.value) return
  acting.value = true
  reapplyError.value = null
  try {
    order.value = await purchaseApi.updateFinancing(order.value.id, { financedAmount: reapplyAmount.value })
    close()
  } catch (err: any) {
    reapplyError.value = err?.response?.data?.message || t('purchase.errors.actionFailed')
  } finally {
    acting.value = false
  }
}

// ---- cancelling, refunds and disputes
const cancelling = ref(false)
async function cancelWithReason(reason: string) {
  order.value = await purchaseApi.cancel(order.value!.id, reason || undefined)
}
/** What the closed order did with a paid deposit; null while there is nothing to show. */
const depositRefundState = computed<'PENDING' | 'REFUNDED' | 'FORFEITED' | null>(() => {
  switch (order.value?.deposit?.status) {
    case 'REFUND_PENDING':
      return 'PENDING'
    case 'REFUNDED':
      return 'REFUNDED'
    case 'FORFEITED':
      return 'FORFEITED'
    default:
      return null
  }
})
async function saveRefundAccount(account: string) {
  order.value = await purchaseApi.setRefundAccount(order.value!.id, account)
}
async function openDispute(reason: string) {
  order.value = await purchaseApi.openDispute(order.value!.id, reason)
}

// ---- agreement modal
const activeAgreement = ref<PurchaseAgreementResponse | null>(null)
const loadingAgreement = ref(false)
const signing = reactive({ accepted: false, name: '', scrolled: false, attempted: false, busy: false, error: null as string | null })

// ---- what an admin does on an order: waive the deposit, sign for the provider
const adminBusy = ref(false)
const waiveReason = ref('')
const waiveError = ref('')
const countersignError = ref('')
const canWaiveDeposit = computed(
  () => auth.isAdmin && !orderClosed.value && !!order.value?.deposit && ['DUE', 'PENDING', 'FAILED'].includes(order.value.deposit.status)
)

async function waiveDeposit(close: () => void) {
  if (!order.value || !waiveReason.value.trim()) return
  adminBusy.value = true
  waiveError.value = ''
  try {
    await purchaseApi.waiveDeposit(order.value.id, waiveReason.value.trim())
    waiveReason.value = ''
    close()
    await load(true)
  } catch (e: any) {
    waiveError.value = e?.response?.data?.message || tr('The deposit could not be waived.')
  } finally {
    adminBusy.value = false
  }
}

async function countersign(a: PurchaseAgreementResponse) {
  if (!(await confirmDialog(tr('Sign this agreement for the provider? It cannot be undone.')))) return
  adminBusy.value = true
  countersignError.value = ''
  try {
    await purchaseApi.countersignAgreement(a.id)
    await load(true)
  } catch (e: any) {
    countersignError.value = e?.response?.data?.message || tr('The agreement could not be countersigned.')
  } finally {
    adminBusy.value = false
  }
}

async function openAgreement(summary: PurchaseAgreementResponse) {
  Object.assign(signing, { accepted: false, name: '', scrolled: false, attempted: false, busy: false, error: null })
  activeAgreement.value = { ...summary, content: null }
  loadingAgreement.value = true
  try {
    activeAgreement.value = await purchaseApi.getAgreement(order.value!.id, summary.id)
  } catch (err: any) {
    signing.error = err?.response?.data?.message || t('purchase.errors.loadFailed')
  } finally {
    loadingAgreement.value = false
  }
}
function closeAgreement() {
  activeAgreement.value = null
}
async function signActive() {
  if (!activeAgreement.value || !order.value) return
  signing.attempted = true
  if (!signing.scrolled || !signing.accepted || signing.name.trim().length < 3) return
  signing.busy = true
  signing.error = null
  try {
    await purchaseApi.signAgreement(order.value.id, activeAgreement.value.id, {
      templateId: activeAgreement.value.templateId,
      accepted: true,
      signatoryFullName: signing.name.trim()
    })
    closeAgreement()
    await load()
  } catch (err: any) {
    signing.error = err?.response?.data?.message || t('purchase.errors.actionFailed')
  } finally {
    signing.busy = false
  }
}

watch(() => route.params.id, () => {
  depositReturnHandled = false
  load()
})
onMounted(() => load())
</script>

<style scoped>
.agreement-readonly :deep(h1) { font-size: 1.125rem; font-weight: 800; margin-bottom: 0.75rem; }
.agreement-readonly :deep(h2) { font-size: 1rem; font-weight: 700; margin: 1.25rem 0 0.5rem; }
.agreement-readonly :deep(p) { margin-bottom: 0.75rem; }
.agreement-readonly :deep(ol) { list-style: decimal; margin: 0 0 0.75rem 1.25rem; }
.agreement-readonly :deep(ul) { list-style: disc; margin: 0 0 0.75rem 1.25rem; }
.agreement-readonly :deep(hr) { margin: 1rem 0; }
</style>
