import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import MortgageEstimator from './MortgageEstimator.vue'
import { monthlyInstallment } from '@/features/purchase/utils/financing'
import { formatPrice } from '@/shared/utils'

const offer = {
  id: 'a',
  creditProductName: 'Home Loan',
  interestRate: 12,
  maxTenureMonths: 240,
  maxLoanToValueRatio: 0.8
}

describe('MortgageEstimator', () => {
  it('hides itself when there is no price or no offer with a rate', () => {
    expect(mount(MortgageEstimator, { props: { price: 0, offers: [offer] } }).find('[data-testid="mortgage-estimator"]').exists()).toBe(false)
    expect(mount(MortgageEstimator, { props: { price: 1_000_000, offers: [] } }).find('[data-testid="mortgage-estimator"]').exists()).toBe(false)
    // An offer without a rate cannot drive an estimate.
    expect(mount(MortgageEstimator, { props: { price: 1_000_000, offers: [{ id: 'x', maxLoanToValueRatio: 0.8 }] } }).find('[data-testid="mortgage-estimator"]').exists()).toBe(false)
  })

  it('finances the loan-to-value share by default and shows the matching instalment', () => {
    const price = 1_000_000
    const wrapper = mount(MortgageEstimator, { props: { price, offers: [offer] } })
    expect(wrapper.find('[data-testid="mortgage-estimator"]').exists()).toBe(true)
    // 80% LTV -> finance 800,000 at the real 12% over the offer's 240 months.
    const expected = monthlyInstallment(800_000, 12, 240)
    expect(wrapper.find('[data-testid="mortgage-monthly"]').text()).toContain(formatPrice(expected, 'ETB'))
  })

  it('reads the real rate, never an invented one (0% interest-free is honoured)', () => {
    const wrapper = mount(MortgageEstimator, {
      props: { price: 1_000_000, offers: [{ ...offer, interestRate: 0 }] }
    })
    const expected = monthlyInstallment(800_000, 0, 240)
    expect(wrapper.find('[data-testid="mortgage-monthly"]').text()).toContain(formatPrice(expected, 'ETB'))
  })
})
