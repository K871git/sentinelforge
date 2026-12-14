# BST504MJ — Business Statistics: Key Concepts
> SPPU MCA Sem 1 | UE: 60 marks | 5 Units × 20% each

---

## Unit 1 — Descriptive Statistics

### Data Types
| Type | Example |
|------|---------|
| Nominal | Gender, City name |
| Ordinal | Ratings (1–5), Rank |
| Interval | Temperature (°C) — no true zero |
| Ratio | Height, Weight — has true zero |

### Measures of Central Tendency
- **AM (Arithmetic Mean)** = ΣX / N (simple) | Σ(w·x) / Σw (weighted)
- **GM (Geometric Mean)** = (X1·X2·...·Xn)^(1/n) → used for growth rates
- **HM (Harmonic Mean)** = n / Σ(1/Xi) → used for rates/speeds
- **Median** = middle value; for grouped: M = L + [(N/2 - cf)/f] × h
- **Mode** = most frequent; for grouped: Z = L + [f1-f0 / 2f1-f0-f2] × h
- **Quartiles Q1, Q2, Q3** → divide data into 4 parts; Deciles (10 parts); Percentiles (100 parts)

### Measures of Dispersion
- **Range** = Max − Min (simplest, affected by extremes)
- **Mean Deviation** = Σ|X - X̄| / N
- **Variance** σ² = Σ(X - X̄)² / N
- **Standard Deviation** σ = √Variance
- **CV (Coefficient of Variation)** = (σ / X̄) × 100% → compares variability across datasets

### Skewness & Kurtosis
- **Pearson's Skewness** = (Mean − Mode) / SD  or  3(Mean − Median) / SD
- **Bowley's Skewness** = (Q3 + Q1 − 2Q2) / (Q3 − Q1)
- Positive skew → tail on right | Negative skew → tail on left
- **Kurtosis**: Leptokurtic (peaked) > 3, Mesokurtic = 3 (normal), Platykurtic < 3

---

## Unit 2 — Probability Theory

### Core Concepts
- **Sample Space (S)** = all possible outcomes
- **Event** = subset of S
- **Mutually Exclusive** = P(A ∩ B) = 0

### Probability Definitions
- **Classical** = Favourable outcomes / Total outcomes
- **Empirical** = frequency of event / total experiments
- **Axiomatic** = P(S)=1, P(A) ≥ 0, P(A∪B) = P(A)+P(B) for mutually exclusive

### Theorems
- **Addition**: P(A∪B) = P(A) + P(B) − P(A∩B)
- **Multiplication**: P(A∩B) = P(A) × P(B|A)
- **Conditional**: P(A|B) = P(A∩B) / P(B)
- **Independent events**: P(A∩B) = P(A) × P(B)
- **Bayes' Theorem**: P(Ai|B) = P(B|Ai)·P(Ai) / Σ P(B|Aj)·P(Aj)

### Random Variables
- **Discrete RV** → Probability Mass Function (PMF), Σ P(x) = 1
- **Continuous RV** → Probability Density Function (PDF), ∫f(x)dx = 1
- **CDF** F(x) = P(X ≤ x)
- **E(X)** = Σ x·P(x) | **Var(X)** = E(X²) − [E(X)]²

### Key Distributions
| Distribution | Mean | Variance | Use |
|---|---|---|---|
| Bernoulli | p | p(1-p) | Single trial, success/fail |
| Binomial B(n,p) | np | np(1-p) | n trials, fixed p |
| Poisson(λ) | λ | λ | Rare events, large n small p |

- **Binomial**: P(X=r) = C(n,r) · pʳ · (1-p)^(n-r)
- **Poisson**: P(X=k) = e^(-λ) · λᵏ / k!

---

## Unit 3 — Continuous Probability Distributions

### Distributions Summary
| Distribution | Key Feature |
|---|---|
| Uniform U(a,b) | f(x) = 1/(b-a), mean = (a+b)/2 |
| Exponential | f(x) = λe^(-λx), memoryless property |
| Normal N(μ,σ²) | Bell curve, symmetric, mean=median=mode |
| Standard Normal | Z = (X-μ)/σ, N(0,1) |

### Normal Distribution — Must Know
- 68% data within ±1σ | 95% within ±2σ | 99.7% within ±3σ
- **Z-score** = (X − μ) / σ → look up in z-table
- Normal approx to Binomial: use when n large (n>30), np>5, nq>5

### Central Limit Theorem (CLT)
> "Sampling distribution of X̄ approaches Normal as n→∞, regardless of population distribution"
- Mean of sampling dist = μ
- Standard Error (SE) = σ / √n

### Other Distributions
- **Chi-square (χ²)**: used in goodness of fit & independence tests; df = k-1
- **t-distribution**: small samples (n<30), unknown σ; symmetric, heavier tails than Z
- **F-distribution**: ratio of two variances; always positive; used in ANOVA

### Sampling
- **Parameter** = population measure | **Statistic** = sample measure
- Methods: Simple Random, Stratified, Cluster, Systematic
- **Standard Error of Mean** = σ/√n

---

## Unit 4 — Statistical Inference & Hypothesis Testing

### Estimation
- **Point Estimate**: single value (e.g., X̄ for μ)
- **Interval Estimate**: X̄ ± Z·(σ/√n) → Confidence Interval
- Good estimator: **Unbiased** (E(θ̂)=θ), **Consistent**, **Efficient**

### Hypothesis Testing Framework
1. H₀ (Null) vs H₁ (Alternate)
2. Set Level of Significance α (usually 0.05 or 0.01)
3. Choose test statistic
4. Calculate test value
5. Compare with critical value → Reject or Fail to Reject H₀

### Error Types
| | H₀ True | H₀ False |
|---|---|---|
| Reject H₀ | Type I Error (α) | Correct ✓ |
| Fail to Reject | Correct ✓ | Type II Error (β) |

### Tests Quick Reference
| Test | When to Use | Formula |
|---|---|---|
| Z-test (1-sample) | σ known, n≥30 | Z = (X̄−μ₀) / (σ/√n) |
| Z-test (2-sample) | Compare 2 means, large n | Z = (X̄1−X̄2) / SE |
| t-test (1-sample) | σ unknown, n<30 | t = (X̄−μ₀) / (s/√n), df=n-1 |
| t-test (paired) | Before/after, same subjects | t = d̄ / (sd/√n) |
| t-test (2-sample) | 2 independent groups, small n | pooled formula |
| F-test | Compare 2 variances | F = s1²/s2² |
| One-way ANOVA | ≥3 group means | F = MSB/MSW |
| χ² Goodness of Fit | Observed vs expected freq | χ² = Σ(O-E)²/E |
| χ² Independence | 2 categorical variables | same formula, df=(r-1)(c-1) |

### Non-Parametric Tests
- **Sign Test**: positive/negative signs of differences; no distribution assumption
- **Mann-Whitney U Test**: compares 2 independent groups without normality assumption

---

## Unit 5 — Regression and Correlation

### Correlation
- **Karl Pearson's r** = Σ[(X-X̄)(Y-Ȳ)] / √[Σ(X-X̄)²·Σ(Y-Ȳ)²]
  - r ∈ [-1, 1]; |r|=1 perfect, r=0 no linear relation
- **Spearman's Rank Correlation** rs = 1 − [6·Σd² / n(n²−1)]
  - Used when data is ordinal or non-normal

### Simple Linear Regression
- **Model**: Ŷ = a + bX
- **b (slope)** = Σ(X-X̄)(Y-Ȳ) / Σ(X-X̄)²
- **a (intercept)** = Ȳ − b·X̄
- **R² (Coefficient of Determination)** = r² → % of variation explained by X
- **Standard Error of Estimate** = √[Σ(Y-Ŷ)² / (n-2)]

### Multiple Linear Regression
- Ŷ = b₀ + b₁X₁ + b₂X₂ + ... + bₖXₖ
- Assumptions: linearity, independence, homoscedasticity, normality of residuals
- **Residual Analysis**: check for patterns in (Ŷ vs residual) plot

### Time Series Components
| Component | Description |
|---|---|
| Trend (T) | Long-term direction |
| Seasonal (S) | Regular periodic fluctuation |
| Cyclical (C) | Irregular long waves |
| Irregular (I) | Random/unpredictable |

- **Moving Average**: smooth out short-term fluctuations
- **Least Squares for Trend**: fit Y = a + bT to time series data
