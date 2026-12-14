# BST504MJ — Business Statistics: Exam Questions
> SPPU MCA Sem 1 | Focus: University Exam (60 marks, 3 hrs)
> Mix of 2-mark, 5-mark, and 10-mark style questions

---

## Unit 1 — Descriptive Statistics

### Short Answer (2–3 marks)
1. What are the four types of data? Give one business example for each.
2. Differentiate between mean, median, and mode. When is each preferred?
3. What is Coefficient of Variation? Why is it used instead of SD for comparison?
4. Define skewness. How does Pearson's skewness differ from Bowley's?
5. What is the difference between variance and standard deviation?
6. Define quartiles, deciles, and percentiles.

### Long Answer (5–10 marks)
7. The monthly sales (in ₹000s) of a company for 6 months are: 45, 60, 55, 70, 65, 80.
   Calculate: AM, GM, HM, Median, Variance, SD, CV.

8. From the following frequency distribution, calculate mean, median, and mode:
   | Class | 0-10 | 10-20 | 20-30 | 30-40 | 40-50 |
   |-------|------|-------|-------|-------|-------|
   | Freq  |  5   |  10   |  20   |  10   |   5   |

9. Compute Pearson's and Bowley's coefficient of skewness for the following data and interpret:
   Mean = 28, Median = 25, Mode = 20, Q1 = 15, Q3 = 40, SD = 10.

10. Draw and explain: histogram, frequency polygon, ogive, and pie chart. When is each used?

---

## Unit 2 — Probability Theory

### Short Answer (2–3 marks)
1. State Bayes' theorem. What is its significance in business?
2. Differentiate between mutually exclusive and independent events.
3. What is a random variable? Distinguish between discrete and continuous RV.
4. What is PMF? What conditions must it satisfy?
5. State properties of Binomial distribution.
6. When is the Poisson distribution used instead of Binomial?

### Long Answer (5–10 marks)
7. A bag contains 5 red and 3 blue balls. Two balls are drawn without replacement.
   Find P(both red), P(one of each colour).

8. In a factory, machine A produces 60% of output with 2% defective, machine B produces 40% with 3% defective.
   An item is found defective. What is the probability it came from machine A? (Apply Bayes' theorem)

9. A coin is tossed 10 times. Find the probability of getting:
   (a) exactly 6 heads   (b) at least 8 heads   (c) at most 2 heads
   [Use Binomial distribution]

10. On average 3 calls arrive per minute at a call center. Find the probability that:
    (a) exactly 2 calls arrive in a minute   (b) no calls in a minute   (c) more than 2 calls
    [Use Poisson distribution]

11. Find E(X) and Var(X) for: X: 1, 2, 3, 4 with P(X): 0.1, 0.3, 0.4, 0.2

---

## Unit 3 — Continuous Probability Distributions

### Short Answer (2–3 marks)
1. State the Central Limit Theorem. Why is it important in statistics?
2. What is Standard Normal Distribution? How do you convert X to Z?
3. Differentiate between t-distribution and Z-distribution.
4. What is Standard Error of Mean? How does sample size affect it?
5. What is the memoryless property of Exponential distribution?
6. Define F-distribution. When is it used?

### Long Answer (5–10 marks)
7. The heights of 1000 students are normally distributed with μ = 165 cm, σ = 10 cm.
   How many students have height: (a) between 155 and 175 cm?  (b) above 180 cm?  (c) below 150 cm?
   [Use z-table areas]

8. A population has mean 50 and SD 8. Samples of size 64 are drawn.
   (a) Find SE of mean.  (b) P(X̄ between 48 and 52)?  (c) Apply CLT — why is it valid here?

9. Explain chi-square distribution, t-distribution, and F-distribution with their degrees of freedom and uses.

10. A fair die is rolled: X ~ Uniform {1,2,3,4,5,6}. Find mean, variance, P(X ≥ 4).

---

## Unit 4 — Statistical Inference & Hypothesis Testing

### Short Answer (2–3 marks)
1. Differentiate between Type I and Type II error. Give business examples.
2. What is a p-value? How is it used in hypothesis testing?
3. When do you use a t-test instead of z-test?
4. What are null and alternate hypotheses? Give an example.
5. What is level of significance? What are common values?
6. Differentiate between one-tailed and two-tailed test.

### Long Answer (5–10 marks)
7. A company claims average delivery time is 5 days. A sample of 36 deliveries shows X̄ = 5.4 days, σ = 1.2 days.
   Test the claim at α = 0.05. (Use Z-test)

8. A new drug is tested on 15 patients. Before: mean BP = 150, After: mean BP = 145, SD of differences = 8.
   Test if the drug significantly reduces BP. (Use paired t-test, α = 0.05)

9. Three machines produce outputs: A: [22,25,28], B: [30,32,29], C: [20,22,24].
   Test if mean outputs differ significantly using One-way ANOVA at α = 0.05.

10. A survey of 200 people shows:
    | Opinion | Favour | Against | Neutral |
    |---------|--------|---------|---------|
    | Observed | 90 | 70 | 40 |
    | Expected | 80 | 80 | 40 |
    Test goodness of fit at α = 0.05 using chi-square test.

11. Two samples: n1=10 (s1²=25), n2=12 (s2²=18). Test H₀: σ1² = σ2² at α=0.05 using F-test.

12. Explain Mann-Whitney U test. When is it preferred over t-test?

---

## Unit 5 — Regression and Correlation

### Short Answer (2–3 marks)
1. What does r = 0.9 indicate? What about r = -0.9?
2. Differentiate between Karl Pearson's r and Spearman's rank correlation.
3. What is R²? What does R² = 0.85 mean in context?
4. What is the difference between correlation and causation?
5. Name the 4 components of time series. Give one real-world example of each.
6. What is residual analysis? Why is it done after regression?

### Long Answer (5–10 marks)
7. Given data:
   | X | 2 | 4 | 6 | 8 | 10 |
   |---|---|---|---|---|---|
   | Y | 5 | 7 | 9 | 11 | 13 |
   Find: (a) Karl Pearson's r  (b) Regression line Ŷ on X  (c) Predict Y when X=7

8. Sales of a product for 5 years: 200, 220, 240, 260, 280 (₹000s).
   (a) Fit a linear trend using Least Squares  (b) Forecast for year 6  (c) Calculate 3-year moving average

9. Two judges rank 7 candidates as follows:
   | Candidate | A | B | C | D | E | F | G |
   |-----------|---|---|---|---|---|---|---|
   | Judge 1   | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
   | Judge 2   | 2 | 4 | 1 | 3 | 7 | 5 | 6 |
   Calculate Spearman's rank correlation and interpret.

10. What are the assumptions of Multiple Linear Regression? Explain the role of each assumption.

---

## Quick Formulas Sheet

| Concept | Formula |
|---------|---------|
| AM | ΣX/N |
| GM | (X1·X2·...Xn)^(1/n) |
| HM | n/Σ(1/Xi) |
| Variance σ² | Σ(X-X̄)²/N |
| SD σ | √Variance |
| CV | (σ/X̄)×100 |
| Pearson Skewness | (Mean-Mode)/SD |
| Bowley's Skewness | (Q3+Q1-2Q2)/(Q3-Q1) |
| Binomial P(X=r) | C(n,r)·pʳ·qⁿ⁻ʳ |
| Poisson P(X=k) | e⁻λ·λᵏ/k! |
| Z-score | (X-μ)/σ |
| SE of Mean | σ/√n |
| Z-test | (X̄-μ)/(σ/√n) |
| t-test | (X̄-μ)/(s/√n) |
| χ² | Σ(O-E)²/E |
| Pearson's r | Σ[(X-X̄)(Y-Ȳ)] / √[Σ(X-X̄)²·Σ(Y-Ȳ)²] |
| Spearman's rs | 1 - 6Σd²/n(n²-1) |
| Regression slope b | Σ(X-X̄)(Y-Ȳ)/Σ(X-X̄)² |
| Regression intercept a | Ȳ - b·X̄ |
| Bayes' P(Ai\|B) | P(B\|Ai)·P(Ai) / Σ P(B\|Aj)·P(Aj) |
