/* Case Room aptitude practice: original authored bank for two logical topics.
   Critical reasoning: statement and assumptions, statement and courses of action, cause and effect, strengthen or weaken an argument, statement and inference.
   True, False or Cannot say: short business and civic passages, each with three or four statements.
   Written for Case Room; not taken from any book, prep site or past paper. Edit items here. */
(function (root) {
  const ASSUME = ['Only assumption I is implicit', 'Only assumption II is implicit', 'Either assumption I or II is implicit', 'Neither assumption I nor II is implicit', 'Both assumptions I and II are implicit'];
  const ACTION = ['Only course of action I follows', 'Only course of action II follows', 'Either course of action I or II follows', 'Neither course of action I nor II follows', 'Both courses of action I and II follow'];
  const CAUSE = ['Statement I is the cause and statement II is its effect', 'Statement II is the cause and statement I is its effect', 'Both statements I and II are independent causes', 'Both statements I and II are effects of independent causes', 'Both statements I and II are effects of some common cause'];
  const TFC = ['True', 'False', 'Cannot say'];

  const assumption = (n, level, statement, a, b, answer, explanation, tip) => ({ id: 'cr-' + n, topic: 'critical', kind: 'cr-assumption', level, answer, explanation, tip,
    prompt: `Statement: ${statement}\n\nAssumptions:\nI. ${a}\nII. ${b}\n\nWhich of the following is correct?`, options: ASSUME });
  const action = (n, level, statement, a, b, answer, explanation, tip) => ({ id: 'cr-' + n, topic: 'critical', kind: 'cr-action', level, answer, explanation, tip,
    prompt: `Statement: ${statement}\n\nCourses of action:\nI. ${a}\nII. ${b}\n\nWhich of the following follows?`, options: ACTION });
  const cause = (n, level, lead, a, b, answer, explanation, tip) => ({ id: 'cr-' + n, topic: 'critical', kind: 'cr-cause', level, answer, explanation, tip,
    prompt: `${lead}\nI. ${a}\nII. ${b}\n\nHow are the two statements related?`, options: CAUSE });
  const argument = (n, level, text, ask, options, answer, explanation, tip) => ({ id: 'cr-' + n, topic: 'critical', kind: 'cr-argument', level, answer, explanation, tip,
    prompt: `${text}\n\n${ask === 'strengthen' ? 'Which of the following, if true, most strengthens the argument?' : 'Which of the following, if true, most weakens the argument?'}`, options });
  const inference = (n, level, statement, options, answer, explanation, tip) => ({ id: 'cr-' + n, topic: 'critical', kind: 'cr-inference', level, answer, explanation, tip,
    prompt: `Statement: ${statement}\n\nWhich of the following can be inferred from the statement?`, options });

  const ITEMS = [
    // ---------- Easy ----------
    assumption('01', 'easy', 'The municipal corporation has advised residents of low-lying wards to move their vehicles to higher ground before the heavy rain forecast for tomorrow.',
      'Heavy rain may cause waterlogging in the low-lying wards.', 'Every resident of these wards owns a vehicle.', 0,
      'The advice makes sense only if the forecast rain is expected to flood these wards, so I is taken for granted. II fails because the advice is about “their vehicles”: it applies to the residents who have one, and does not need every resident to own one.',
      'Ask of each assumption: if this were false, would the statement stop making sense? Strong words such as “every” and “all” are rarely taken for granted.'),
    assumption('02', 'easy', 'To shorten the queues at the passport seva centre, the regional office has started giving applicants fixed appointment slots.',
      'A fixed-slot system can shorten the queues.', 'Applicants will be willing to book a slot in advance.', 4,
      'The slot system is introduced “to shorten the queues”, so the office takes it for granted that it can do so (I). It also takes for granted that applicants will actually book and use slots (II); if they refused, the system would achieve nothing.',
      'When a step is introduced to achieve an aim, both “it can achieve the aim” and “people will take it up” are usually implicit.'),
    action('03', 'easy', 'Several streetlights on the road to the government college have been off for three weeks, and students returning after evening classes say that they feel unsafe.',
      'The municipal electricity section should repair the streetlights at once.', 'The college should stop all its evening classes.', 0,
      'The problem is dark streets, and repairing the lights tackles it directly (I). Stopping “all” evening classes is an extreme step that punishes students and leaves the lights broken, so II does not follow.',
      'A good course of action is practical and removes the cause of the problem. Be wary of drastic steps that merely avoid it.'),
    cause('04', 'easy', 'Two statements are given.',
      'The state government cut the price of diesel by ₹3 a litre last month.', 'Bus operators in the state have announced a reduction in their fares.', 0,
      'A cheaper fuel lowers the operators’ running costs, which makes a fare cut possible; a fare cut cannot change the government’s diesel price. So I is the cause and II its effect. Calling them independent ignores the obvious link through costs.',
      'Ask which event could make the other happen, and check that the reverse could not.'),
    cause('05', 'easy', 'Two statements are given.',
      'Many shops in the old market stayed closed on Tuesday.', 'The traders’ association had called a one-day bandh for Tuesday.', 1,
      'The bandh call (II) explains why the shops were shut (I). The shops closing could not have caused the association to call the bandh earlier. Reading I as the cause reverses the order of events.',
      'The cause usually comes first, or at least explains the other statement. Test the reverse reading before you answer.'),
    argument('06', 'easy', 'Argument: The college should keep its library open until 9 p.m. on weekdays, because most students live in the hostel and have no quiet place to study in the evening.', 'strengthen', [
      'A survey shows that most hostel students would use the library in the evening if it were open.', 'The library has recently bought 2,000 new titles.', 'Many students already study in empty classrooms in the evening.', 'The library staff at present finish work at 5 p.m.'], 0,
      'The argument rests on students needing and using an evening study place. Evidence that most hostel students would use the library supports that directly. The new titles are irrelevant to opening hours, and the empty classrooms weaken the claim that there is “no quiet place”.',
      'Strengthening evidence connects to the reason given in the argument, not just to its topic.'),
    inference('07', 'easy', 'The state electricity board has announced that, from 1 April, a household that uses fewer than 100 units in a month will not be charged for electricity for that month.', [
      'Every household in the state will get free electricity.', 'A household that uses 80 units in April will pay nothing for that month.', 'A household that uses exactly 100 units in April will pay nothing for that month.', 'The board will lose money because of the scheme.'], 1,
      'Eighty units is fewer than 100, so that household pays nothing. The tempting wrong option is the household using exactly 100 units: “fewer than 100” does not include 100. The board’s loss is not stated, and “every household” ignores the 100-unit limit.',
      'Check the boundary: “fewer than 100” and “100 or fewer” are different.'),
    inference('08', 'easy', 'A survey of the 400 students living in a hostel found that 300 of them eat breakfast in the hostel mess every day.', [
      'Exactly 100 of the students do not eat breakfast in the mess every day.', 'The remaining 100 students never eat breakfast in the mess.', 'The mess serves tasty food.', 'Most students prefer the mess to outside food.'], 0,
      'If 300 of 400 eat there every day, the other 100 do not eat there every day, so “exactly 100 do not eat there every day” follows. “Never” is much stronger than “not every day”: those 100 may eat there on some days. The other two are plausible but are not stated.',
      '“Not every day” and “never” are different claims. An inference must follow from the numbers, not from what is likely.'),

    // ---------- Medium ----------
    assumption('09', 'medium', 'The district library will stay open until 8 p.m. on weekdays from next month, instead of closing at 5 p.m.',
      'Library users are not allowed to borrow books after 5 p.m.', 'Every member of the library will use the extended hours.', 3,
      'Nothing in the decision depends on a borrowing rule, so I is not taken for granted. II is too strong: the library expects some people to benefit, not “every member”. Neither is implicit.',
      '“Every”, “all”, “always” and “only” make an assumption much harder to defend. The policy needs only that some people will benefit.'),
    action('10', 'medium', 'A fire broke out in a godown in the old part of the city last night. The fire engines took over forty minutes to reach it because the lanes were blocked by parked vehicles and encroachments.',
      'The authorities should clear the encroachments and enforce a no-parking rule on the lanes that fire engines need to use.', 'A sub-station of the fire department should be set up nearer to the old part of the city.', 4,
      'The problem is the long time taken to reach the fire. Clearing the lanes (I) removes the cause of the delay, and a nearer sub-station (II) shortens the distance to be covered. Both are practical and both address the problem, so both follow.',
      'More than one course of action can follow. Judge each on its own against the problem; do not pick just one by habit.'),
    action('11', 'medium', 'Many students of a village school drop out after Class 8 because the nearest higher secondary school is 12 km away and no bus runs on that route.',
      'The government should shut down all schools that have fewer than 100 students.', 'The state transport corporation should start a bus service on that route at school timings.', 1,
      'A bus at school timings solves the real obstacle, which is distance (II). Closing all small schools (I) is far too sweeping and would make the access problem worse, not better.',
      'A course of action must address this problem and be reasonable. Orders that apply to “all” schools in a case about one village usually fail.'),
    cause('12', 'medium', 'Both statements are about the hill town of Ooty this month.',
      'Sales of woollen clothes have risen sharply.', 'Hotels report a steep rise in their fuel bills for room heaters.', 4,
      'Neither event makes the other happen: buying a sweater does not raise hotels’ heating bills, nor the reverse. Both are explained by one common cause, a cold spell. The tempting choice is that one causes the other, because they happened together.',
      'If two statements move together but neither can produce the other, look for a third factor behind both.'),
    argument('13', 'medium', 'Argument: The company’s new mobile app has made customers more loyal, because the number of repeat orders has doubled since the app was launched.', 'weaken', [
      'Most customers have downloaded the app.', 'The company’s rivals have also launched apps.', 'In the same period the company gave a 30% discount on every repeat order.', 'The app has a simple design.'], 2,
      'The argument says the app caused the rise in repeat orders. A 30% discount on repeat orders gives another explanation for the same rise, which weakens the claim. Most customers downloading the app slightly helps the argument, and rivals’ apps or the design say nothing about the cause.',
      'To weaken a cause-and-effect argument, offer another cause for the same effect.'),
    argument('14', 'medium', 'Argument: The city should ban plastic carry bags in all its markets, since plastic bags clog the drains and cause waterlogging in the monsoon.', 'strengthen', [
      'Many shopkeepers give plastic bags free of charge.', 'Cloth bags cost more than plastic bags.', 'Plastic bags are light and easy to carry.', 'A study of last monsoon’s drain blockages found plastic bags to be the main material in most of them.'], 3,
      'The argument depends on plastic bags really being what blocks the drains. The study shows exactly that. Free bags and light bags describe why bags are popular, and the higher cost of cloth bags weakens the case for a ban.',
      'Look for the option that supports the reason given, not merely the conclusion’s topic.'),
    inference('15', 'medium', 'In a test by a consumer forum, none of the 12 brands of packaged honey sold in the city passed all five purity checks, though nine passed at least three.', [
      'Nine brands passed exactly three checks.', 'Packaged honey is unsafe to eat.', 'Three brands failed every check.', 'Every brand failed at least one of the five checks.'], 3,
      'If none passed all five, every brand failed at least one. “Nine passed at least three” does not mean exactly three, and nothing says any brand failed all five. “Unsafe to eat” goes beyond the purity checks.',
      '“At least” sets a minimum, not an exact number. Beware of options that turn “not all” into “none” or “exactly”.'),
    inference('16', 'medium', 'The Chennai Metro will run one extra train between 8 a.m. and 10 a.m. on weekdays from next Monday. The weekend timetable will not change.', [
      'Extra trains will also run at weekends.', 'The existing weekday trains were not enough for the morning crowd.', 'There will be one more train in the weekday morning peak from next Monday.', 'The weekend timetable was changed earlier.'], 2,
      'The statement says one extra train will run in the weekday morning window, which is exactly “one more train in the weekday morning peak”. That the existing trains “were not enough” is plausible but is not stated, since the reason for the extra train is not given. Extra trains at weekends contradict the statement, and an earlier change to the weekend timetable is not mentioned.',
      'A plausible reason is not an inference. Only choose what the statement itself supports.'),

    // ---------- Hard ----------
    assumption('17', 'hard', 'The housing society has decided to install CCTV cameras at all its entrances to deter theft.',
      'Thefts have already taken place in the society.', 'The presence of cameras can discourage people from stealing.', 1,
      'To “deter” theft the society must believe that cameras discourage thieves (II). It does not need to have suffered thefts already: prevention can be pre-emptive, so I is plausible but not necessary.',
      'A plausible background fact is not an assumption. Ask whether the statement would still make sense if the fact were false.'),
    assumption('18', 'hard', 'A private bank has advertised that customers who open a salary account before 31 March will receive a free debit card with an accident cover of ₹5 lakh for one year.',
      'Customers are likely to be attracted by a free accident cover.', 'Customers will keep their accounts after the free cover ends.', 0,
      'An offer made to win accounts takes for granted that the benefit appeals (I). The bank may hope that customers stay, but the offer makes sense without taking that for granted, so II is not implicit. The wording “for one year” limits the offer and does not assume anything about later years.',
      'A hope about the future is not the same as an assumption the statement needs in order to work.'),
    action('19', 'hard', 'The number of students failing mathematics in the Class 10 board examination of a district has risen for the third year in a row, though the syllabus and the question pattern have not changed.',
      'All mathematics teachers of the district should be dismissed at once.', 'The district education officer should lower the pass mark in mathematics.', 3,
      'The need is to find out why results are falling and to help students. Dismissing “all” teachers is extreme and unfair, and lowering the pass mark hides the failures without fixing anything. Neither addresses the cause.',
      'When both courses are either extreme or only cosmetic, the answer is often “neither”.'),
    cause('20', 'hard', 'Both statements are about the sharp fall in sales at a bookshop near a city college last quarter.',
      'A large online retailer began selling textbooks in the city at a 30% discount.', 'The college that supplied most of the shop’s customers shifted to a new campus 15 km away.', 2,
      'Each event could by itself have reduced the shop’s sales, and neither made the other happen, so they are independent causes of the same fall. They are not effects: both are things that happened to the shop, not results of something else.',
      'When two events are each a reason for the same outcome and unconnected to each other, they are independent causes.'),
    cause('21', 'hard', 'Two statements are given.',
      'Cotton prices in the Rajkot market have fallen sharply after a bumper crop.', 'Several schools in Chennai were shut for two days after heavy rain.', 3,
      'Each statement carries its own explanation: a bumper crop for the cotton prices, and heavy rain for the school closures. The two causes have nothing to do with each other, so both statements are effects of independent causes.',
      'If each statement contains its own separate reason, they are effects of independent causes.'),
    argument('22', 'hard', 'Argument: Since the “no-bag Saturday” began in the city’s schools, students’ test scores have improved. So no-bag Saturday improves learning.', 'weaken', [
      'Most parents have welcomed no-bag Saturday.', 'The scores improved only in schools that also began extra weekday tuition in the same term.', 'Students now carry lighter bags on Saturdays.', 'Teachers say that Saturday classes are more relaxed.'], 1,
      'The extra tuition in the very schools where scores rose offers another explanation for the improvement, which weakens the claim that no-bag Saturday is the reason. Parental approval, lighter bags and relaxed classes do not bear on whether scores rose because of the scheme.',
      'Look for a second change that happened at the same time; it gives the effect another cause.'),
    inference('23', 'hard', 'Some of the engineers in a plant are also members of the trade union. All members of the trade union attended the general meeting.', [
      'At least some of the engineers in the plant attended the general meeting.', 'All the engineers in the plant attended the general meeting.', 'Some members of the trade union are not engineers.', 'No engineer in the plant was absent from the general meeting.'], 0,
      'The engineers who are union members are in the union, and all union members attended, so at least those engineers attended. “All engineers” and “no engineer absent” stretch “some” into “all”. Whether the union has non-engineer members is not stated.',
      'A “some” in the premises can only give a “some” in the inference.'),
    inference('24', 'hard', 'The company announced that its profit this quarter was 20% higher than in the previous quarter, which itself was 10% lower than in the same quarter last year.', [
      'This quarter’s profit is exactly 10% higher than in the same quarter last year.', 'This quarter’s profit is lower than in the same quarter last year.', 'This quarter’s profit is higher than in the same quarter last year.', 'Profit has risen in each of the last three quarters.'], 2,
      'Take last year’s quarter as 100: the previous quarter is 90 and this quarter is 90 × 1.2 = 108, which is higher than 100. So “higher” follows, but not “exactly 10% higher”: the tempting 20 − 10 is wrong because the percentages apply to different bases. The statement says nothing about three quarters of rises.',
      'Successive percentage changes multiply; they do not add or subtract.'),

    // ---------- Advanced ----------
    assumption('25', 'advanced', 'The state has made it compulsory for every new building taller than 15 metres to have a rainwater harvesting system.',
      'Buildings shorter than 15 metres do not need rainwater harvesting.', 'Rainwater harvesting systems can be installed and made to work in tall buildings.', 1,
      'Making something compulsory takes for granted that it can be done (II). I is the converse trap: a height limit may be set for convenience or to phase in the rule, and does not assume that shorter buildings have no need. The wording “taller than 15 metres” only fixes who must comply.',
      'A cut-off in a rule does not assume the opposite for those below it.'),
    assumption('26', 'advanced', 'The Chief Minister has appealed to farmers to adopt drip irrigation to conserve water.',
      'Farmers are not aware of drip irrigation.', 'Drip irrigation is the only way to conserve water.', 3,
      'An appeal to adopt something does not require that people have never heard of it: they may know it and find it costly. II fails because of “the only way”: the appeal needs only that drip irrigation conserves water, not that nothing else does.',
      'Be careful with “the only” in an assumption, and with assumptions that merely explain why people have not yet acted.'),
    action('27', 'advanced', 'Many patients at a district hospital complain that the hospital pharmacy often runs out of essential medicines, forcing them to buy them at higher prices from shops outside.',
      'The hospital administration should review how the pharmacy orders and stocks essential medicines and correct the shortages.', 'The hospital should tell all patients to bring their own medicines before they are admitted.', 0,
      'The problem is the shortage of stock, and fixing how the pharmacy orders and stocks medicines (I) tackles it at the source. Asking patients to bring their own medicines (II) only passes the burden to the patients and is impractical, especially in emergencies.',
      'A course of action that shifts the burden to the people complaining seldom addresses the problem.'),
    action('28', 'advanced', 'A college’s sports committee finds that the annual sports meet cannot be held in the afternoon this year, because practical examinations will be held in the afternoon sessions on all the days that were set aside for it.',
      'The sports meet should be held in the morning session on the days fixed.', 'The sports meet should be held in the evening, after the examinations end.', 2,
      'Each course gets rid of the clash on its own, and the statement gives no ground to prefer one. They are alternatives: the meet cannot be held both in the morning and in the evening on the same days, and one of them is enough. So either I or II follows.',
      '“Either … or” fits when two options are equally acceptable ways of solving the problem and only one is needed.'),
    cause('29', 'advanced', 'Two statements are given.',
      'The state has made helmets compulsory for pillion riders.', 'Sales of helmets in the city have risen by 40% this month.', 0,
      'The new rule gives pillion riders a reason to buy helmets, so I is the cause and II its effect. Rising sales do not create the rule. The two are not independent, and no third event is needed to explain them.',
      'A rule or announcement that changes what people must do is often the cause of a change in behaviour.'),
    argument('30', 'advanced', 'Argument: The management of a software company says that a four-day work week of ten hours a day would raise productivity, because employees would have longer weekends to recover and would be fresher on working days.', 'strengthen', [
      'In a trial at the company’s Pune office, employees on a four-day week did more work per hour and took fewer sick days than those on a five-day week.', 'Many employees live more than 25 km from the office.', 'The company’s competitors work six days a week.', 'Employees at the company like long weekends.'], 0,
      'The claim is that a four-day week raises productivity. A trial that shows more work per hour and fewer sick days is direct evidence for it. Liking long weekends is about preference, not productivity, and distance from the office or the competitors’ work week do not bear on it.',
      'Prefer evidence about the outcome the argument is about (productivity) to evidence about preferences.'),
    argument('31', 'advanced', 'Argument: The Gram Panchayat says that its ban on liquor shops within 1 km of the village has reduced crime, because the number of police cases from the village fell from 48 to 30 in the year after the ban.', 'weaken', [
      'Many villagers support the ban.', 'The village’s population grew during the same year.', 'In the same year the village’s police station was shifted 20 km away, and villagers now report only serious incidents.', 'The ban was announced at a public ceremony.'], 2,
      'The argument treats fewer registered cases as proof of less crime. If villagers now report only serious incidents because the station is far away, fewer cases may mean fewer reports, not less crime. A growing population would, if anything, make the fall more impressive, and support or ceremony is irrelevant.',
      'When an argument uses a count of reported events as evidence, ask whether the reporting itself changed.'),
    inference('32', 'advanced', 'A hospital’s records show that of the 600 patients admitted last month with dengue, 540 had visited a waterlogged area in the previous fortnight, while only 150 of the 2,400 patients admitted for other illnesses had done so.', [
      'Visiting a waterlogged area causes dengue.', 'Most of the patients admitted last month had visited a waterlogged area.', 'Dengue spreads only through waterlogged areas.', 'Fewer than a tenth of the patients admitted for other illnesses had visited a waterlogged area.'], 3,
      'For the other illnesses the share is 150 out of 2,400, which is 6.25%, less than a tenth. “Most patients” fails: in all, 690 of 3,000 visited such an area. The records show an association, not a cause, so “causes dengue” and “only through” go beyond the statement.',
      'Compute the exact share before trusting an option. A strong association in records does not prove cause.'),

    // ---------- Expert ----------
    assumption('33', 'expert', 'An airline has announced that passengers who check in online may carry 5 kg more cabin baggage than those who check in at the airport counter.',
      'The airline benefits when more passengers check in online.', 'Passengers value an extra baggage allowance.', 4,
      'Offering a perk to change behaviour takes for granted that the perk is worth something to passengers (II) and that the change helps the airline, for instance by easing counter work (I). If either were false, the offer would have no purpose.',
      'A reward offered to change people’s behaviour assumes both that people want it and that the change is worth rewarding.'),
    action('34', 'expert', 'The number of cases pending in a district consumer court has crossed 8,000, and complainants wait more than two years for a verdict.',
      'The government should abolish the consumer court and send all cases to the civil courts.', 'The court should be told to decide the pending cases on the papers alone, without hearing either party.', 3,
      'The aim is to cut delay fairly. Abolishing the court would pass the backlog to civil courts that are already crowded, and deciding cases “without hearing either party” denies both sides a fair hearing. Neither is a practical, fair step.',
      'A step that speeds things up by denying a fair hearing, or by moving the problem elsewhere, does not follow.'),
    action('35', 'expert', 'A study found that employees of a call centre who work night shifts for more than six months report much higher fatigue and absenteeism.',
      'The company should rotate night-shift duties among employees at regular intervals.', 'The company should arrange health check-ups and counselling for night-shift staff.', 4,
      'The problem is the harm from long spells of night work. Rotating the duty (I) reduces the time any one person spends on nights, and check-ups and counselling (II) help staff cope and catch problems early. Both are practical and relevant, so both follow.',
      'Judge each course separately against the problem. Two sensible steps can both follow.'),
    cause('36', 'expert', 'Two statements are given.',
      'Enrolment in Class 1 of a village school has risen by 60% this year.', 'The school began serving a free breakfast to all its students last year.', 1,
      'The breakfast scheme started earlier and gives families a clear reason to enrol children, so II is the cause and I its effect. Seeing the rise in enrolment first is the trap: more children could not have led the school to start a scheme that had begun a year earlier.',
      'Check the order in time as well as the logic; the statement that came first is often the cause.'),
    cause('37', 'expert', 'Both statements are about a district in Marathwada after its monsoon rains failed this year.',
      'Several farmers in the district have asked banks to restructure their crop loans.', 'The prices of pulses in the district’s markets have risen sharply.', 4,
      'Neither makes the other happen: farmers asking for restructuring does not raise pulse prices, and dearer pulses do not cause the requests. Both follow from the failed monsoon, which spoiled crops (so loans cannot be repaid) and cut supply (so prices rise). They are effects of a common cause.',
      'Two results of the same event are not causes of one another. Look for the shared origin.'),
    argument('38', 'expert', 'Argument: The transport department says that replacing all diesel buses by electric buses within five years will cut the city’s vehicle emissions sharply, because diesel buses produce the largest share of those emissions.', 'strengthen', [
      'Electric buses cost twice as much as diesel buses.', 'Diesel buses cause nearly 40% of the city’s vehicle emissions, and the power for the new buses will come mainly from solar plants.', 'Several other cities already run electric buses.', 'Diesel buses carry more passengers a day than electric buses will.'], 1,
      'The plan works only if buses are a large source and if electric buses do not just move the pollution to power stations. The option about nearly 40% from diesel buses and solar power for the new ones supports both. The cost and the number of other cities say nothing about emissions, and carrying more passengers does not help the claim.',
      'The best strengthener supports the premise and also closes an obvious gap in the argument.'),
    argument('39', 'expert', 'Argument: A coaching institute claims that its “Smart Revision” programme is the reason why 92% of its students cleared this year’s entrance examination, against a state average of 40%.', 'weaken', [
      'The institute has 30 branches in the state.', 'Students in the programme pay higher fees.', 'The programme includes weekly tests.', 'The institute admits only students who have scored above 90% in a qualifying test, and its students passed at a similar rate in the years before the programme began.'], 3,
      'If the institute picks only high scorers, and its students passed at a similar rate before the programme existed, then the high pass rate is explained by who joins, not by the programme. The number of branches, the fees and weekly tests do not show that the programme is not the cause.',
      'A high success rate may reflect who is selected rather than what is taught. Look for selection and for the same result without the programme.'),
    inference('40', 'expert', 'In a panchayat election the winner got 45% of the votes cast and the runner-up 35%. The rest of the votes were shared among three other candidates, none of whom got more than 10%.', [
      'The winner got a majority of the votes cast.', 'The winner got more than twice as many votes as the three other candidates together.', 'The runner-up lost by fewer than 5 percentage points.', 'Fewer than half of the voters chose either the winner or the runner-up.'], 1,
      'The three others together got 100 − 45 − 35 = 20%, and 45% is more than twice 20%, so “more than twice” follows. A majority needs more than 50%, so “a majority” fails, and the winning margin was 10 points, not under 5. Together the top two got 80%, which is well over half.',
      'Add up the shares first. “More than 40%” is not a majority, and “twice” can be checked in a line.')
  ];

  const passage = (id, level, title, text, qs) => ({ id, level, title, text, questions: qs.map((q, i) => ({ id: `${id}-q${i + 1}`, prompt: `Statement: ${q[0]}\n\nBased only on the passage, is the statement true, false or cannot be said?`, options: TFC, answer: q[1], explanation: q[2], tip: q[3] })) });
  const T = 0, F = 1, C = 2;
  const PASSAGES = [
    passage('tf-01', 'easy', 'Bus pass counters',
      'The Karnataka State Road Transport Corporation has added three counters for monthly bus passes to the single counter that the Majestic bus stand already had. The counters work from 7 a.m. to 7 p.m. on weekdays and from 8 a.m. to 1 p.m. on Saturdays, and they are closed on Sundays. Students can apply with a college identity card, while senior citizens must show proof of age. The corporation says that passengers waited an average of 45 minutes at the single counter, and it hopes to bring this below 15 minutes. A pass can be renewed on the corporation’s website, but a new pass requires a visit to a counter. Officials expect about 6,000 applications in the first week of June.', [
        ['The Majestic bus stand now has four counters for monthly passes.', T, 'The stand “already had” a single counter and three were added, which makes four.', 'Do the simple arithmetic the passage allows.'],
        ['A first-time pass can be obtained on the corporation’s website.', F, 'The passage says “a new pass requires a visit to a counter”; only renewals can be done online.', 'Separate what is said about renewals from what is said about new passes.'],
        ['The counters are open on Sunday mornings.', F, 'The passage says the counters “are closed on Sundays”, which rules out Sunday mornings as well.', 'A closed day is closed for every hour of it.'],
        ['The new counters will bring the waiting time below 15 minutes.', C, 'The corporation only “hopes to bring this below 15 minutes”. A hope is not a result, and the passage gives no figures on the effect of the new counters.', 'A plan or hope in a passage does not make a statement true.']]),
    passage('tf-02', 'easy', 'Sharma Textiles',
      'Sharma Textiles, a family firm in Surat, sold sarees only to local shops until 2019. That year it began selling through an online marketplace, and within two years online orders made up 40% of its sales. The owner, Mr Sharma, says the move helped the firm to survive the lockdown, when most local shops were shut. Today the firm employs 85 people, 30 more than in 2019. It still sells to local shops, but their share of its sales has fallen. The firm plans to open a second unit in Navsari next year if its online sales keep growing, though it has not yet bought any land there.', [
        ['By 2021 online orders made up 40% of the firm’s sales.', T, 'Online selling began in 2019 and “within two years online orders made up 40% of its sales”, so by 2021 the share had reached 40%.', 'Work out the dates from the passage.'],
        ['The firm employed 55 people in 2019.', T, 'It employs 85 people today, “30 more than in 2019”, so it had 55 in 2019.', 'Use the figures as given; do not add outside facts.'],
        ['The firm has bought land in Navsari.', F, 'The passage says it “has not yet bought any land there”.', 'A plan is not an achievement.'],
        ['The firm’s sales to local shops have fallen in rupee terms.', C, 'Only the local shops’ share of sales has fallen. If total sales grew, the rupee amount could have risen, stayed the same or fallen, and the passage does not say which.', 'A fall in a share does not tell you what happened to the amount.']]),
    passage('tf-03', 'medium', 'Waste segregation drive',
      'From 1 July, the Greater Chennai Corporation will collect household waste only if it has been separated into wet and dry waste. Residents who do not separate it will be warned twice and fined ₹500 from the third instance. Apartment complexes with more than 50 flats must also set up their own compost units within six months. The corporation says that segregation at source in the pilot zones raised the share of waste that was recycled from 12% to 31% in a year. Officials add that collection staff were not trained to handle segregated waste until this year. A residents’ association has said that it supports the rule but wants the fine reduced.', [
        ['A household that fails to separate its waste for the first time will be fined ₹500.', F, 'Residents “will be warned twice and fined ₹500 from the third instance”, so a first lapse brings only a warning.', 'Look at when a penalty starts, not just what it is.'],
        ['An apartment complex with exactly 50 flats must set up a compost unit.', C, 'The rule applies to complexes “with more than 50 flats”. The passage does not say what happens to a complex with exactly 50, so the statement cannot be settled.', 'The rule names “more than 50”; for exactly 50 the passage says nothing, so do not guess.'],
        ['In the pilot zones, the share of waste recycled more than doubled in a year.', T, 'The share rose “from 12% to 31%”, which is more than double (24%).', 'Compare with the doubled value, not just the difference.'],
        ['Most residents of the city support the rule.', C, 'Only “a residents’ association” is said to support it. One group’s view does not show what most residents think.', 'Do not turn one group’s opinion into the view of everyone.']]),
    passage('tf-04', 'medium', 'A cloud kitchen',
      'Ruchi Kitchens, a cloud kitchen in Pune, began with a single outlet and now runs six, all in rented premises. It has no dining area, and all its orders come through two delivery apps, which together charge it 22% of every bill. Last year its revenue rose by 35%, but its profit rose by only 10%, because the app charges and the rents went up. The founder, Ruchi Menon, says the firm will launch its own app this year, which she expects will cut the commission it pays. She also says that most of its customers are under 35, though she has no survey to prove it.', [
        ['Customers can eat at any Ruchi Kitchens outlet.', F, 'The passage says the firm “has no dining area”, so no outlet serves diners on the premises.', 'Check each claim against a direct statement in the passage.'],
        ['Last year the firm’s profit grew faster than its revenue.', F, 'Revenue rose by 35% and profit by “only 10%”, so profit grew more slowly.', 'Read which figure belongs to which quantity.'],
        ['The firm’s own app will reduce the commission it pays.', C, 'Ms Menon only “expects” the app to cut the commission. An expectation about the future does not settle whether it will happen.', 'A founder’s expectation is not a fact.'],
        ['Rising rents were one reason why profit grew more slowly than revenue.', T, 'Profit rose only 10% “because the app charges and the rents went up”, so rents were one of the reasons.', 'A reason that is named in the passage is a reason, even if it is not the only one.']]),
    passage('tf-05', 'hard', 'Flood relief',
      'After the floods in the district, the state has sanctioned ₹180 crore for relief. Some of the money will go to temporary shelters and some to repairing roads, but all the funds for crop compensation will come from a separate scheme of the Centre. The collector reported that 62 of the district’s 90 villages were affected, and that every affected village had at least one damaged school building. Relief camps were run in 41 villages. Compensation to farmers has not begun, because the survey of crop damage is still going on. The collector expects the survey to end within three weeks, but says the schedule may change if the rain returns.', [
        ['Money for crop compensation will come out of the ₹180 crore sanctioned by the state.', F, 'The passage says “all the funds for crop compensation will come from a separate scheme of the Centre”.', 'Notice who is paying for what.'],
        ['At least 62 school buildings in the district were damaged.', T, 'Each of the 62 affected villages had “at least one damaged school building”, and schools in different villages are different buildings, so there are at least 62.', 'A “each has at least one” statement gives a minimum for the total.'],
        ['Relief camps were run only in villages that were affected by the floods.', C, 'The passage says that camps were run in 41 villages and that 62 villages were affected, but it never says that the camps were confined to affected villages.', 'Do not assume what is plausible but unstated.'],
        ['The survey of crop damage has been completed.', F, 'The passage says the survey “is still going on”.', 'A survey that is expected to end has not ended yet.']]),
    passage('tf-06', 'hard', 'A new bank branch',
      'The Coastal Cooperative Bank opened a branch in Udupi in March 2022. In its first year the branch gathered deposits of ₹40 crore, and in its second year the deposits rose by a further ₹25 crore. The branch gave loans of ₹18 crore in the second year, all to small traders; in the first year it gave no loans. The manager says that loans to farmers will start only after the branch has completed three years. The head office says that the branch has been profitable since its second year. Staff strength has remained at 12 since the opening.', [
        ['By the end of its second year the branch held deposits of ₹65 crore.', T, 'It gathered ₹40 crore in the first year and the deposits “rose by a further ₹25 crore” in the second, which gives ₹65 crore.', 'Add the stages in the right order.'],
        ['In its first year the branch gave loans of ₹18 crore.', F, 'The loans of ₹18 crore were given “in the second year”; “in the first year it gave no loans”.', 'Check the time frame of each figure.'],
        ['The bank plans to open more branches in Udupi district.', C, 'The passage speaks only of this branch; it says nothing about the bank’s plans for other branches.', 'A statement about something the passage never mentions cannot be settled.'],
        ['The branch has more staff now than when it opened.', F, 'Staff strength “has remained at 12 since the opening”, so it has not grown.', '“Remained” means no change.']]),
    passage('tf-07', 'advanced', 'The widened road',
      'A study of the road between the town of Hosur and the nearby industrial estate found that accidents rose after the road was widened to four lanes in 2020. The report notes that vehicle speeds also rose after the widening, and that the number of vehicles using the road doubled between 2020 and 2023. Local traders believe the accidents are caused by the speed and not by the widening itself. The study did not examine whether the road surface or the lighting had changed. It recommends speed cameras, and says that most of the serious accidents involved two-wheelers, though it does not give the exact share. The transport department will consider the report next month.', [
        ['Accidents on the road rose after it was widened.', T, 'The study “found that accidents rose after the road was widened”. The statement says only that one followed the other, which is what the passage says.', 'Separate “followed” from “was caused by”.'],
        ['Local traders blame the widening of the road itself for the accidents.', F, 'They believe the accidents are caused “by the speed and not by the widening itself”, which is the opposite of the statement.', 'A cause named in the passage may be a different one from the one in the statement.'],
        ['Most of the serious accidents involved two-wheelers.', T, 'The study says that “most of the serious accidents involved two-wheelers”; the missing exact share does not change that.', 'An unknown exact figure does not cancel a stated “most”.'],
        ['There were fewer vehicles on the road in 2019 than in 2023.', C, 'The number of vehicles doubled “between 2020 and 2023”. The passage gives no figure for 2019, so a comparison with 2019 cannot be made.', 'Watch the years: figures for one period do not describe another.']]),
    passage('tf-08', 'advanced', 'A delivery start-up',
      'QuickCart, a grocery delivery start-up in Hyderabad, says it delivers within 20 minutes in the areas where it has dark stores. It has dark stores in 14 localities and plans to add 6 more by December. Its orders per day grew from 8,000 to 20,000 in a year, but it also lost money on every order because of the discounts it offered. The founders say they will stop the heavy discounts once daily orders reach 30,000. An investor has said in public that she believes the firm will become profitable within two years.', [
        ['QuickCart plans to have dark stores in 20 localities by December.', T, 'It has 14 now and “plans to add 6 more by December”, which makes 20. The statement is about the plan, as the passage is.', 'Check that the statement claims no more than the passage does.'],
        ['QuickCart made a profit on each order before it began offering discounts.', C, 'It lost money “because of the discounts”, but the passage does not say what happened on each order before the discounts. The firm may have broken even or lost for other reasons.', 'A cause for a loss does not show a profit without it.'],
        ['Daily orders more than doubled in a year.', T, 'Daily orders grew “from 8,000 to 20,000”, which is two and a half times as many.', 'Compare with twice the starting figure.'],
        ['The founders will stop the heavy discounts when daily orders reach 20,000.', F, 'The passage says they will stop “once daily orders reach 30,000”.', 'A figure that is close to the passage’s but not the same is a trap.']]),
    passage('tf-09', 'expert', 'Water tariff',
      'The Pune Municipal Corporation revised its water tariff last year. A household using up to 15,000 litres a month pays a flat charge, while one using more pays an extra rate for every additional 1,000 litres. Since the revision, the corporation’s water revenue has risen by 18%, though the total water supplied has fallen by 6%. An official argues that the fall shows households are saving water because of the new tariff. Residents’ groups point out that the supply also fell because two of the city’s four treatment plants were shut for repairs for part of the year. The corporation has not published figures on water use per household.', [
        ['Water revenue rose even though the quantity of water supplied fell.', T, 'Revenue “has risen by 18%, though the total water supplied has fallen by 6%”.', 'Read both figures in the same sentence.'],
        ['Households have reduced their water use since the tariff was revised.', C, 'The official says so, but the supply also fell because plants were shut, and “the corporation has not published figures on water use per household”. The passage does not settle it.', 'An argument reported in a passage is not a proved fact; see what evidence is given.'],
        ['A household using 12,000 litres in a month pays only the flat charge.', T, 'The flat charge covers “up to 15,000 litres a month”, and 12,000 is below that.', 'Apply the stated limit to the number in the statement.'],
        ['A household using 17,000 litres in a month pays the extra rate on all 17,000 litres.', F, 'The extra rate applies “for every additional 1,000 litres” above 15,000, which is the last 2,000 litres, not the whole amount.', 'Notice what “additional” covers: only the part above the limit.']]),
    passage('tf-10', 'expert', 'A sweet-shop chain',
      'Annapurna Sweets sells through 40 outlets, of which 25 are owned by the company and the rest are franchises. A franchise holder pays a one-time fee of ₹10 lakh and 6% of monthly sales to the company. The company says that franchise outlets earn higher sales per outlet, on average, than company-owned ones, but that it spends more on training for franchise staff. Last year no franchise outlet closed, while two company-owned outlets did. The company will open ten more outlets next year, all of them franchises, and expects to earn more from franchise fees than from the sales of its own outlets within five years.', [
        ['Annapurna Sweets has 25 franchise outlets.', F, 'The company sells through 40 outlets, “of which 25 are owned by the company”, so the franchises number 15.', 'Check which group the number belongs to.'],
        ['A franchise outlet that sells ₹5 lakh in a month pays the company ₹30,000 for that month, apart from the one-time fee.', T, 'A franchise holder pays “6% of monthly sales”, and 6% of ₹5 lakh is ₹30,000.', 'Apply the percentage to the figure in the statement and leave out the one-time fee.'],
        ['Company-owned outlets were less profitable than franchise outlets last year.', C, 'The passage compares sales per outlet, not profits, and says the company spends more on training for franchises. Profit is never compared.', 'Sales and profit are different measures; do not swap them.'],
        ['Company-owned outlets are more likely than franchise outlets to close in a given year.', C, 'Last year two owned outlets and no franchise closed, but that is a single year. The passage gives no basis for saying what happens in a typical year.', 'One year’s result is not a general rule.']])
  ];

  const api = { ITEMS, PASSAGES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.APTITUDE_REASONING = api;
})(this);
