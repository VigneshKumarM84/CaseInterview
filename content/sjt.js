/* Situational judgement practice: an original bank of workplace scenes for an Indian first job or internship.
   Every scenario has four responses with a key rating (4 very effective, 3 fairly effective, 2 fairly ineffective,
   1 counter-productive). Employers write their own keys; this one follows common guidance (own the problem, be
   honest, keep commitments, involve the right person early, protect the customer) and is a practice aid, not a
   prediction. SJTLogic checks the bank's shape (see validateBank) and tests/sjt.test.cjs enforces it. */
(function (root) {
  const COMPETENCIES = [
    { id: 'ownership', title: 'Ownership', tests: 'Owning a problem and following it through, including your own mistakes.' },
    { id: 'integrity', title: 'Integrity', tests: 'Honesty, rules, confidentiality and speaking up when something is wrong.' },
    { id: 'prioritising', title: 'Prioritising', tests: 'Handling deadlines, competing requests and your own time.' },
    { id: 'customer', title: 'Customers and stakeholders', tests: 'Dealing fairly and honestly with customers, clients and people outside your team.' },
    { id: 'teamwork', title: 'Teamwork', tests: 'Working with colleagues, sharing credit and handling disagreement.' },
    { id: 'learning', title: 'Learning', tests: 'Using feedback, learning from mistakes and coping with new situations.' }
  ];
  const STYLES = [
    { id: 'direct', title: 'Deal with it yourself, now', verb: 'deals with it yourself straight away' },
    { id: 'involve', title: 'Involve the right person while you act', verb: 'consults or informs the right person while you act' },
    { id: 'escalate', title: 'Hand it upward early', verb: 'hands it upward or to someone else early' },
    { id: 'defer', title: 'Wait or avoid', verb: 'waits or avoids the problem' },
    { id: 'cut', title: 'Cut a corner or bend a rule', verb: 'cuts a corner or bends a rule' }
  ];
  const Q = 'How effective is each response?';
  const S = (id, competency, level, role, situation, question, responses, principle) => ({
    id, competency, level, role, situation, question: question || Q, principle,
    responses: responses.map(([text, rating, style, why]) => ({ text, rating, style, why }))
  });

  const SCENARIOS = [
    /* ---------- Ownership ---------- */
    S('own-tracker', 'ownership', 1, 'Sales intern, FMCG distributor, Indore',
      'Your supervisor, Mr Joshi, asked you to log every outlet visit in the shared tracker before leaving each evening. During the festival week you skipped three days of entries, and nobody has mentioned it. The weekly review is tomorrow at 10 a.m., and Mr Joshi usually projects the tracker on the screen. You still have your visit notes in your notebook and about two hours before the office closes.', null, [
        ['Fill the three days with the average of your other days so the totals look steady.', 1, 'cut', 'Invented numbers will be used in the review to judge outlets and routes, and they put your name against false data.'],
        ['Fill in the three days from your notebook tonight, then tell Mr Joshi in the morning that they were entered late.', 4, 'involve', 'Real data is in the tracker before the review, and Mr Joshi hears about the lapse from you rather than from the edit times.'],
        ['Wait to see whether anyone notices, and fill in the entries only if Mr Joshi asks.', 2, 'defer', 'The review will show gaps in front of the team, and you will be fixing it under pressure instead of calmly.'],
        ['Fill in the three days from your notebook tonight and leave it there, because the review is about this week\'s visits and Mr Joshi has plenty to worry about already.', 3, 'direct', 'The data is corrected, but Mr Joshi cannot tell whether your tracker can be trusted on other days.']
      ], 'When you miss a commitment, fix it with real facts and say so before anyone finds out.'),
    S('own-scrap', 'ownership', 2, 'Management trainee, auto-components plant, Pune',
      'Your plant head asked you to find out why scrap on Line 3 rose from 2% to 4% this month. You find that most of the extra scrap came from the night shift, after a tool change on the 9th. The tool belongs to the maintenance team. The night supervisor, Ravi, is friendly but says scrap is "normal variation". Your report is due on Friday, and nobody expects a full answer from a trainee.', 'What is the best way to handle your report?', [
        ['Report that scrap rose and that night shift is higher, and leave the cause to maintenance since the tool is theirs.', 2, 'escalate', 'The plant head gets a symptom with no cause, and the pattern you found is passed on without anyone checking the tool.'],
        ['Accept Ravi\'s view that it is normal variation and report the figures without comment.', 1, 'defer', 'You would set aside a clear pattern linked to a date, and the extra scrap would carry on every night.'],
        ['Ask maintenance to replace the tool at once and quote your findings as proof that it is the cause, because the dates match and waiting for more evidence will only cost more scrap.', 2, 'escalate', 'You claim more than the data shows, and an expensive change may not fix scrap that has another cause.'],
        ['Report the pattern with the dates, say what you cannot yet prove, and ask Ravi and maintenance to check the tool with you before Friday.', 4, 'involve', 'The plant head gets honest findings, and the people who can test the tool are working on it before the deadline.']
      ], 'Own the question to the end: say what the evidence shows, say what it does not, and bring in the people who can test it.'),
    S('own-refund', 'ownership', 1, 'Customer-support associate, e-commerce, Hyderabad',
      'A customer messages that the refund for a returned phone cover has not arrived after nine days. You see the refund was approved by your colleague Meera, who is on leave this week. Meera\'s note says "sent to finance", with no date. The customer is polite but says this is her third message, and you have 20 other chats open.', null, [
        ['Tell her you will find out where the refund is stuck and message her by tomorrow evening, then ask finance for its status today.', 4, 'involve', 'She gets a real commitment you can keep, and finance is chased while the case is still fresh.'],
        ['Tell her refunds can take ten working days and ask her to wait a few more days.', 2, 'defer', 'You have not checked that it is a normal delay, so she may wait while a stuck refund stays stuck.'],
        ['Tell her it is Meera\'s case and she will have to wait until Meera is back.', 1, 'defer', 'A third message gets a fourth, and the customer learns that nobody in the company owns her problem.'],
        ['Tell her it will be credited by tomorrow so she calms down and stops writing, and then chase finance as hard as you can to make that true.', 2, 'direct', 'You promised a date you do not control, and if it slips she will trust you less than before.']
      ], 'Take the case over, promise only what you control, and say when you will come back.'),
    S('own-recon', 'ownership', 2, 'Operations analyst, bank, Chennai',
      'You prepare a daily reconciliation of ATM cash dispensed against settlement. This morning a colleague from the next team tells you your Tuesday file had a formula error that double-counted one branch\'s ₹1.8 lakh. The figure has already gone to the treasury team. Correcting it would change Tuesday\'s balance but not this week\'s total, and nobody downstream has noticed. Your team lead, Mrs Pillai, has not been told.', null, [
        ['Correct the file and send the new version without comment, since the weekly total is unaffected and a long explanation would only make a small error look like a big one.', 2, 'cut', 'Treasury may already have used Tuesday\'s number, and a silent change leaves them unable to tell why it moved.'],
        ['Leave Tuesday as it is, since the weekly total is right and nobody has been affected.', 1, 'defer', 'A known wrong figure stays in the record, and the same formula will go on producing errors.'],
        ['Correct the file, tell your team lead and the treasury team what changed and why, and add a check to your template.', 4, 'involve', 'The record is right, the people who used the number know, and the error cannot easily happen again.'],
        ['Tell your team lead about the error and ask her to decide whether treasury needs to be told.', 3, 'escalate', 'Your lead is informed, but you hand over a correction that is yours to make and the file stays wrong meanwhile.']
      ], 'Fix your own mistake, tell everyone who relied on it, and close the gap that let it happen.'),
    S('own-model', 'ownership', 3, 'Analyst, consulting firm, Gurugram',
      'You own the market-sizing model for a client workshop on Monday. On Saturday evening you spot that you used the wrong population base, so your estimate is about 30% too high. Your manager, Priya, is on a flight and lands on Sunday morning. Your senior associate, Kabir, can be reached but has said he is offline for the weekend. The deck goes to the client at 9 a.m. on Monday.', null, [
        ['Phone Kabir tonight, explain the error and ask him whether to fix it before Monday or wait for Priya, since he is the one who checks the numbers before the deck goes out.', 3, 'escalate', 'Kabir learns of the problem in time, but you pass on a correction that is yours and spend his weekend on a decision you can prepare.'],
        ['Correct the model tonight, send Priya and Kabir a short message with the old and new numbers and what changed, and be ready to walk through it on Sunday.', 4, 'involve', 'The deck is right by Monday, and Priya reads a clear account before she has to defend the number.'],
        ['Correct the model and update the deck without telling anyone, since the right number is what matters.', 2, 'direct', 'Priya may be surprised in front of the client by a figure that differs from her last version.'],
        ['Add a footnote that the estimate is "indicative" and leave the number as it is.', 1, 'cut', 'The client would act on a figure you know is wrong, and the footnote hides that.']
      ], 'Own the correction and make sure the people who will stand behind your numbers hear about it from you.'),
    S('own-stuck', 'ownership', 2, 'Trainee, IT services company, Bengaluru',
      'During training you are assigned a small bug in the client\'s invoice module. You have been stuck for two days, and the sprint closes on Friday. Your mentor, Arjun, is busy with a release but his status says "available for questions". Another trainee, Sneha, says she solved something similar and offers to "just do it" for you. You have not yet told anyone that you are struggling with it.', null, [
        ['Write down what you have tried and where you are stuck, and ask Arjun for ten minutes that fit around his release.', 4, 'involve', 'Arjun gets a precise question he can answer quickly, and you still fix the bug yourself.'],
        ['Accept Sneha\'s offer and let her fix it, so the sprint is not delayed.', 1, 'escalate', 'The ticket is closed but you have learned nothing, and the team thinks the work was yours.'],
        ['Keep trying alone until Thursday evening to show you can do it yourself, because asking a busy mentor for help in the middle of a release looks like weakness.', 2, 'direct', 'A third day stuck costs the sprint, and asking late is more expensive than asking now.'],
        ['Ask Sneha to explain her approach, then write the fix yourself and mention it to Arjun at stand-up.', 3, 'involve', 'You learn from a peer and keep the work yours, though Arjun hears about it only afterwards.']
      ], 'Ask for help early and with specifics, but keep the work yours.'),
    S('own-count', 'ownership', 3, 'Store trainee, home appliances retail, Jaipur',
      'The stock-count team finds that the shelf count of a premium blender is 12 short against the system. Your manager, Mr Rathore, is at a regional meeting until the evening. The count-team leader wants a reason for the variance before closing the audit at 5 p.m. You recall that you entered the last delivery of that blender, and you may have keyed the quantity wrongly.', null, [
        ['Tell the count team the shortage is probably theft and ask Mr Rathore to review the CCTV.', 1, 'escalate', 'You accuse people with no evidence, and meanwhile your own possible error stays unchecked.'],
        ['Tell the count team you suspect a keying error on your delivery entry, ask for until 4.30 p.m. to confirm it, and phone Mr Rathore to let him know what you suspect.', 3, 'involve', 'It is honest and gives time, but you report a suspicion before checking, which could send people after a problem you can confirm in minutes.'],
        ['Ask the count team to close the audit with the variance and mention it to Mr Rathore later.', 2, 'defer', 'The audit would record a 12-unit loss that may not exist, and it is harder to reopen afterwards.'],
        ['Check the delivery note against your entry now. If you made the error, tell the count team and Mr Rathore with the evidence and correct the entry.', 4, 'direct', 'You settle the facts first, and a confirmed mistake is fixed and reported before the 5 p.m. close.']
      ], 'Check the facts about your own work first, then report what you find.'),

    /* ---------- Integrity ---------- */
    S('int-friend', 'integrity', 1, 'Operations analyst, bank, Pune',
      'A friend from your college WhatsApp group messages you. His cousin\'s loan application is at your branch, and he asks whether you can "just have a quick look" and tell him if it is likely to be approved. You have access to the loan system for your work, and he promises he will not tell anyone. He is a close friend who has helped you before.', null, [
        ['Look it up and tell him only the status, since it is not a secret to the applicant.', 1, 'cut', 'You would open a customer\'s file with no work reason, and that is a breach even if the news is harmless.'],
        ['Ignore the message, since replying would only invite more questions.', 2, 'defer', 'Your friend is left guessing and may ask again or ask someone else, and the cousin is still without a proper route.'],
        ['Politely say you cannot look at or discuss any customer\'s application, and suggest the cousin ask the branch or call the helpline.', 4, 'direct', 'You keep the rule without a lecture, and the cousin gets a legitimate way to find out.'],
        ['Tell him you will ask your manager whether you are allowed to check, and look at the file only if she agrees, so that nobody can say you acted behind her back.', 3, 'escalate', 'Asking before acting is careful, but it suggests there might be a yes, when the answer should not depend on who asks.']
      ], 'Customer information is for the work, whoever asks.'),
    S('int-invoice', 'integrity', 2, 'Sales intern, FMCG distributor, Lucknow',
      'Your distributor\'s biggest retailer, Gupta Stores, asks you to raise an invoice dated 31 March for goods that will actually be delivered on 3 April. He says it is common practice and helps his year-end claim, and he hints at a large order next month. Your supervisor, Mr Verma, is travelling and will be reachable only on Friday. The goods are already in the warehouse and the truck is booked.', null, [
        ['Decline to date the invoice before delivery, explain that you can bill only on the actual date, and tell Mr Verma about the request when he is reachable.', 4, 'involve', 'You protect the company from a false document, keep the retailer informed, and give Mr Verma the full picture.'],
        ['Raise it as asked this once, since the order next month matters to the distributor.', 1, 'cut', 'A false date puts the distributor\'s accounts and the retailer\'s claim at risk, and your name is on the invoice.'],
        ['Say you will check with Mr Verma on Friday and raise the invoice only if he agrees, so the retailer knows the decision is your supervisor\'s and not yours.', 3, 'escalate', 'You avoid acting alone, but you suggest a false date might be allowed and leave the retailer waiting.'],
        ['Raise the invoice with the delivery date and say nothing about his request, hoping he does not notice.', 2, 'direct', 'The invoice is correct, but he will be surprised on 3 April and your supervisor never learns of the pressure.']
      ], 'Do not put a false date or figure on a document, and tell your manager when someone asks you to.'),
    S('int-printer', 'integrity', 1, 'Analyst, consulting firm, Mumbai',
      'On your way back from a break you find a printed document left on the shared printer. The cover says "Confidential: pricing proposal" and carries the name of another client, and the document belongs to a team on a different project. No one else is nearby, and you are curious because the client is a competitor of the one you work on.', null, [
        ['Read it quickly, since it might help your own project, then put it back.', 1, 'cut', 'You would take advantage of another client\'s confidential information, and that could cost the firm both clients.'],
        ['Leave it where it is and walk away, because it is not yours, it is not your project and anything you do with it could be blamed on you later.', 2, 'defer', 'Anyone passing can read it, and the owner never learns that it was left out.'],
        ['Put it through the shredder to be safe.', 2, 'direct', 'A confidential document is gone with no one told, and the owner may need it for a meeting.'],
        ['Take it to the person named on the cover, or to your manager if you cannot tell whose it is, without reading further than you need to.', 4, 'direct', 'The owner gets the document back quickly, and the information stays within the team that should have it.']
      ], 'Handle information you were not meant to see by returning it, not by using it.'),
    S('int-payroll', 'integrity', 3, 'Trainee, IT services company, Bengaluru',
      'While testing a client\'s payroll module, you notice that the test data looks like real employee records: names, bank account numbers and salaries for about 400 people. Your team lead, Deepa, told everyone to "use whatever data is already there". The contract forbids real personal data in testing, and you have seen colleagues paste samples into their own spreadsheets. You are two weeks into the project.', null, [
        ['Mask the personal fields in your own copy and carry on testing, since you are not sharing the data with anyone and the testing deadline is only a few days away.', 3, 'direct', 'You protect your own use, but the real data stays in the test system and in your colleagues\' spreadsheets.'],
        ['Stop using the data, tell Deepa privately what you found and why it matters, and ask her to raise it with the client\'s data-protection contact.', 4, 'escalate', 'The person who owns the contract can fix the system and the client relationship, and you have kept clear of the breach.'],
        ['Email the client\'s HR head directly before saying anything to your own team.', 2, 'escalate', 'The client hears of a breach before your own company can act, and you have skipped the one person who could have fixed it.'],
        ['Carry on, since Deepa told you to use whatever is there and the responsibility is hers.', 1, 'defer', 'You would keep using 400 people\'s real records in breach of the contract, and an order from a lead does not make it lawful.']
      ], 'When you find a legal or data problem that is bigger than your task, stop using it and tell the person who can act.'),
    S('int-guard', 'integrity', 2, 'Management trainee, press shop, Faridabad',
      'A contract worker tells you after the shift that the guard on a press has been bypassed with a jumper wire for two weeks, because it kept tripping and slowing output. Your supervisor knows and says it will be fixed when the spare part arrives. Output targets for this week are tight, and the press is running again at 6 a.m. tomorrow.', 'What is the most effective way to respond?', [
        ['Tell the operators on that press not to use it until the guard works, then inform your supervisor, so nobody is at risk while the argument about output is settled.', 3, 'direct', 'It protects people straight away, but the supervisor and the safety record do not yet know, so the press may be restarted.'],
        ['Raise it with your supervisor again, asking for a date for the spare part.', 2, 'involve', 'He already knows and has accepted the risk, so you add nothing, and the press runs unguarded until the part arrives.'],
        ['Report it to the plant safety officer today in writing, and ask that the press stays stopped until the guard works.', 4, 'escalate', 'Someone with authority over safety is told before anyone is hurt, and you have a record of having reported it.'],
        ['Note it but leave it, since your supervisor knows and a trainee should not override him.', 1, 'defer', 'A worker could lose a hand at 6 a.m. for the sake of a spare part, and you knew.']
      ], 'Safety risks go to the person responsible for safety, in writing, and straight away.'),
    S('int-report', 'integrity', 3, 'Operations analyst, bank, Nagpur',
      'Your team\'s monthly report to the regulator includes a figure you calculated: accounts reviewed within 7 days. On rechecking, you find it is 86%, not the 94% shown, because a filter you applied by mistake excluded 120 accounts. The report goes out at 4 p.m. today. Your manager, Mr Kulkarni, says, "We are not changing it now; the difference is not material."', null, [
        ['Send the report as it is, since your manager has made the call.', 1, 'defer', 'You would send a regulator a figure you know to be wrong, and you are the one who knows.'],
        ['Send the corrected figure to the regulator yourself without telling Mr Kulkarni.', 2, 'direct', 'The number is right, but you go around your manager, which damages trust and may cost you the job.'],
        ['Send the report as planned and note the filter error in your own file in case it is asked about.', 2, 'cut', 'A private note protects only you, and the regulator still receives a wrong figure.'],
        ['Tell Mr Kulkarni you cannot sign off a figure you know is wrong, show him the filter error and the corrected number, and ask who in compliance should decide before 4 p.m.', 4, 'escalate', 'The decision moves to someone with the authority, with the evidence, and in time.']
      ], 'If you know a number going to a regulator is wrong, say so and take it to the person who can decide.'),
    S('int-aadhaar', 'integrity', 3, 'Customer-support associate, broadband provider, Kolkata',
      'A caller wants to cancel a broadband plan. The account is in his brother\'s name, and the brother is abroad. The caller says he pays the bills, and he gets more irritated as you explain. Your screen shows the account holder\'s full address and Aadhaar number. Company policy says that cancellations need the account holder or an authorised letter and OTP. Several people are waiting in the queue.', null, [
        ['Explain politely that the account holder or an authorised person must request cancellation with an OTP, offer to guide him through that process, and note the call.', 4, 'direct', 'You hold to the policy that protects the account, you give him a way to get what he wants, and the next agent can see what was said.'],
        ['Cancel the plan, since he pays the bills and is getting angry.', 1, 'cut', 'Anyone who sounds confident could close someone else\'s account, and the brother returns to find his connection gone.'],
        ['Hand the call to your team leader, explaining that the caller is not the account holder and is pressing for cancellation.', 3, 'escalate', 'A senior person can handle the pressure, but the policy answer was within your reach and the caller waits again.'],
        ['Ask for the registered mobile number and cancel if he knows it.', 2, 'direct', 'A number can be known by relatives and friends, so it does not prove who is calling.']
      ], 'Check that the person is entitled to act before you act on an account, however upset they are.'),

    /* ---------- Prioritising ---------- */
    S('pri-fest', 'prioritising', 1, 'Sponsorship lead, college fest team, Delhi',
      'You are the sponsorship lead for your college fest. Today you must send a sponsor\'s logo files to the printer by 3 p.m. for banners, and finish a sponsor report your faculty adviser wants "sometime this week". At 1 p.m. a second-year volunteer asks you to help find a missing speaker contact and says it takes only ten minutes. Your team\'s WhatsApp group is full of unread messages.', null, [
        ['Help the volunteer first, since it is quick, she is waiting, and finding the speaker contact now means the rest of your day can run without interruption.', 3, 'direct', 'It would probably work out, but ten minutes tends to stretch, and you then have less margin before a hard deadline.'],
        ['Ask the volunteer to take the problem to the faculty adviser.', 2, 'escalate', 'The adviser is pulled into a small matter, and the volunteer is left without help from the person who has the contacts.'],
        ['Read and answer every WhatsApp message first, so the team knows you are responsive.', 1, 'defer', 'You would spend the buffer before 3 p.m. on messages and could miss the printer, which is the one hard deadline.'],
        ['Send the logos first, tell the volunteer exactly when you can look at the contact (after 3 p.m.), and then work on the report.', 4, 'direct', 'The hard deadline is met, and the volunteer knows when to expect help rather than being brushed off.']
      ], 'Do the work with a hard deadline first, and give the others a time rather than a refusal.'),
    S('pri-floor', 'prioritising', 1, 'Store trainee, department store, Coimbatore',
      'On Saturday morning your manager asks you to finish changing the shelf labels for a weekend sale by 11 a.m. At 10 a.m. a customer asks where the home appliances section is. Ten minutes later a colleague asks you to help carry cartons from the back. Your labels are only half done, and the sale starts at 11. Your manager is in the back office with a supplier.', null, [
        ['Tell the customer you are busy and she should ask someone else, so that you can finish the labels.', 1, 'defer', 'A customer in front of you is turned away to save a few minutes, and she may not come back.'],
        ['Walk the customer to the section, tell your colleague you can help after 11, and go straight back to the labels.', 4, 'direct', 'The customer is served at once, the colleague gets a time, and the deadline stays safe.'],
        ['Help carry the cartons first, since your colleague is also on your team.', 2, 'direct', 'The labels fall further behind and the customer is still waiting at the counter.'],
        ['Tell your manager you cannot finish the labels by 11 and ask her to give the rest to someone else, since the customer and the cartons need your attention too.', 2, 'escalate', 'You hand over a 30-minute job at the first interruption, when a short delay could be handled.']
      ], 'Serve the person in front of you, set a time for the others, and protect the deadline.'),
    S('pri-six', 'prioritising', 2, 'Analyst, consulting firm, Bengaluru',
      'Your senior associate asks for a client slide update by 6 p.m., and your manager separately asks for a cleanup of a survey file, also by 6 p.m. Each told you it is urgent. You estimate each needs about three hours, and it is already 2.30 p.m. They do not know about each other\'s requests. Both are people whose opinion of you matters.', null, [
        ['Do the slide update because the senior associate asked first, and tell your manager at 6 that the cleanup is late.', 2, 'direct', 'Your manager hears bad news at the deadline, with no chance to change the plan or help.'],
        ['Message your manager asking which of the two comes first, and tell the senior associate that you have asked her, since she can overrule either request.', 3, 'escalate', 'It works, but you ask one person when both need to agree, and the senior associate has no say.'],
        ['Tell both in one message, setting out the two deadlines and your estimate, and ask them to agree on the order while you start the shorter job.', 4, 'involve', 'The people who set the priorities settle the conflict at once, and no time is lost while they do.'],
        ['Work through dinner on both and send both late tonight without telling anyone about the problem.', 1, 'cut', 'Both pieces of work would be rushed and late, and nobody could have changed the plan.']
      ], 'When two urgent requests collide, put both in front of the people who asked, and keep working while they decide.'),
    S('pri-dispatch', 'prioritising', 3, 'Management trainee, packaging plant, Aurangabad',
      'An order of 2,000 units is due to ship at 8 p.m., and a penalty of ₹4 lakh applies if it is late. The lot has a surface blemish on 200 units. It is within the customer\'s stated tolerance but outside your plant\'s internal standard. The quality head, Mrs Iyer, is in a meeting until 7 p.m. The dispatch supervisor wants to ship now, and as the trainee on duty you are asked to "hold or release".', null, [
        ['Put the lot on hold, send Mrs Iyer a short written note with the facts and the deadline, and ask for her decision by 7.30 p.m.', 4, 'escalate', 'The person with authority decides on the facts with time to act, and the shipment is held only as long as needed.'],
        ['Release the lot, writing "within customer tolerance" on the paperwork.', 1, 'cut', 'You would release a lot outside your standard without authority, on a note that hides the internal issue.'],
        ['Hold the lot until Mrs Iyer is out of her meeting at 7 p.m. and leave the dispatch supervisor to deal with the customer and the penalty clause.', 2, 'defer', 'Nobody tells her until 7 p.m., which leaves an hour to decide and ship in the worst conditions.'],
        ['Ship the 1,800 good units and hold the 200 for Mrs Iyer\'s decision.', 3, 'direct', 'It limits the penalty, but a partial shipment changes the customer\'s order and is not yours to decide.']
      ], 'When a decision is above your level and the clock is running, get it to the right person quickly, with the facts.'),
    S('pri-week1', 'prioritising', 1, 'Trainee, IT services company, Hyderabad',
      'In your first week, your team lead gives you a list: set up your laptop, complete two mandatory compliance modules by Friday, and read the project documentation. A colleague says the documentation is boring and you should start by fixing "easy tickets" to impress people. You are keen to show you can contribute. Your lead is friendly and said she will check in on Friday afternoon.', null, [
        ['Start fixing tickets now to be noticed, and do the compliance modules on Friday night.', 2, 'direct', 'Eager ticket work is not what you were asked to do first, and Friday night leaves no margin if anything fails.'],
        ['Click through the compliance modules quickly without reading to get them out of the way.', 1, 'cut', 'The modules exist to teach rules you could break by accident, and clicking through may also be tracked.'],
        ['Read all of the documentation thoroughly for three days before doing anything else.', 3, 'direct', 'It builds understanding, but it risks the modules and shows your lead little progress by Friday.'],
        ['Set up the laptop first, do the modules in short slots, read the documentation in the gaps, and ask your lead when you may start a ticket.', 4, 'involve', 'The assigned work is done in order, and your lead decides when you are ready to start on tickets.']
      ], 'Do what you were asked first, then ask before taking on more.'),
    S('pri-shift', 'prioritising', 2, 'Customer-support associate, e-commerce, Noida',
      'At 5.40 p.m., ten minutes before your shift ends, a customer calls about a failed payment on a ₹12,000 order due for delivery tomorrow. Resolving it needs a call to the payments team, which usually takes 30 minutes. Your team leader insists that associates leave on time because of the overtime rules. A colleague on the next shift has not logged in yet.', null, [
        ['Tell the customer you cannot help now and he should call again tomorrow.', 2, 'defer', 'He is sent back to the start the day before delivery, and he may lose the order.'],
        ['Take the call, log the details, tell him honestly what happens next and when he will hear back, hand over to the next shift with notes, and ask your team leader if you need to stay.', 4, 'involve', 'The customer knows what to expect, the work is handed over properly, and the overtime rule is respected.'],
        ['Stay for as long as it takes to solve it yourself and record your hours later.', 2, 'direct', 'It breaks the overtime rule and leaves your team leader unable to plan, even though the customer is helped.'],
        ['Tell the customer it will be sorted before tomorrow\'s delivery.', 1, 'cut', 'You have promised an outcome you do not control, and a missed promise is worse than an honest delay.']
      ], 'Hand over open work with the facts, and never promise what you cannot deliver.'),
    S('pri-monthend', 'prioritising', 3, 'Sales intern, FMCG distributor, Nagpur',
      'It is month-end. Mr Verma has asked you to collect pending payments from three retailers by Friday (₹2.4 lakh in all), prepare the scheme claim file by Thursday noon (₹60,000 for the distributor if on time), and attend a trade-promotion training on Wednesday afternoon. On Tuesday a retailer asks you to move his delivery slot from Thursday to Friday. You are already behind on collections.', null, [
        ['Skip the training and tell no one, so you have the time.', 1, 'cut', 'You would be absent without notice, and Mr Verma finds out only when someone asks where you were.'],
        ['Agree to the retailer\'s change, since the relationship matters more than a slot.', 2, 'defer', 'The change adds another task to the busiest day, and you have made it without checking with Mr Verma.'],
        ['Tell Mr Verma what you cannot do all of, show your plan (claim file first, the largest collection on Wednesday morning) and ask whether the training or the delivery change can move.', 4, 'involve', 'He decides the trade-offs with real information, and the plan puts the money at risk first.'],
        ['Work late every night and say nothing, to get everything done yourself.', 3, 'direct', 'It might work, but any slip would come as a surprise, and Mr Verma lost the chance to help.']
      ], 'When you cannot do everything, show your plan and let your manager choose.'),

    /* ---------- Customers and stakeholders ---------- */
    S('cus-charger', 'customer', 1, 'Store trainee, mobile accessories, Kochi',
      'A customer returns a phone charger she bought 12 days ago because it has stopped working. The store\'s policy is exchange within 7 days; after that, warranty service through the brand. She is upset, says nobody told her, and the receipt shows the policy in small print. Your manager is at lunch, and the queue behind her is growing. She is holding the charger and her voice is rising.', null, [
        ['Apologise that it was not clear, explain that the exchange window has passed but the warranty covers a fault, and start the warranty form with her right now.', 4, 'direct', 'She gets a real route to a replacement, and you have kept the policy without making her feel blamed.'],
        ['Exchange it to avoid a scene, since it is only a ₹400 charger.', 2, 'cut', 'You break a policy that your colleagues will then have to defend to the next customer.'],
        ['Tell her policy is policy and ask her to read the receipt.', 1, 'defer', 'You win the argument and lose a customer, and you also leave her without the warranty route she can use.'],
        ['Explain the policy and ask her to wait fifteen minutes for your manager to decide, because you do not want to make an exception on your own while she is upset.', 3, 'escalate', 'It may produce a fair result, but she waits with a growing queue behind her when the warranty answer was already available.']
      ], 'Explain the rule kindly, and show the customer what you can do within it.'),
    S('cus-monday', 'customer', 2, 'Customer-support associate, e-commerce, Pune',
      'A seller you handle promised a customer on chat that her order would arrive "by Monday". The courier tracking shows it stuck at a hub, and Monday delivery looks impossible. She needs it for a gift on Tuesday. Your team has a rule not to promise delivery dates that logistics has not confirmed. The customer asks directly, "Will it come by Monday, yes or no?"', null, [
        ['Say yes, it should arrive on Monday, and hope it does.', 1, 'cut', 'She plans her gift around a date you know is unlikely, and the failure will land on the company and on you.'],
        ['Say you do not know and ask her to check the tracking page.', 2, 'defer', 'She already looked at the tracking page, and you have given her no help or next step.'],
        ['Say honestly that you cannot confirm Monday, explain what the tracking shows, escalate to logistics now, tell her when you will update her, and offer a refund or replacement if it misses Tuesday.', 4, 'involve', 'She gets the truth, and a real plan with a time, so she can decide about the gift.'],
        ['Say that Monday looks unlikely and that you are sorry.', 3, 'direct', 'It is honest, but it leaves her with no action or alternative.']
      ], 'Be honest about what you cannot confirm, and give the customer a next step.'),
    S('cus-closure', 'customer', 2, 'Operations analyst, bank, Hyderabad',
      'A branch manager, Mrs Reddy, calls to ask you to speed up an account closure for a large customer who is threatening to leave. Standard processing takes three working days, with a mandatory check on pending cheques. It is Wednesday, and the customer wants it closed by Thursday evening. She says, "Please just make an exception." She is polite but clearly under pressure.', null, [
        ['Skip the cheque check this once, because she is a branch manager.', 1, 'cut', 'An unchecked closure can bounce a cheque or leave a dispute, and it is your name on the processing.'],
        ['Tell her you will start now, run the steps that can go in parallel without skipping the cheque check, and give her an honest earliest safe time.', 4, 'direct', 'The customer gets the fastest closure that is safe, and she can manage him with a real time.'],
        ['Tell her it takes three working days, as the rule says, and end the call.', 2, 'defer', 'You protect the rule but give her nothing to offer the customer, and you may have missed a faster safe route.'],
        ['Ask your team head to decide whether to override the timeline, because the branch manager and the customer are both senior and it is not your call.', 3, 'escalate', 'The decision goes to someone who can make it, but you did not look for a faster safe route first.']
      ], 'Keep the control, and look for the fastest safe way to the customer\'s goal.'),
    S('cus-auditor', 'customer', 3, 'Management trainee, auto-components plant, Chakan',
      'A client\'s quality auditor is visiting your plant. While you escort him, he asks about a machine marked "out of service" in the corridor. You know it was taken off the line after producing out-of-tolerance parts last month, and the plant manager, Mr Bhatt, has not yet reported that to the client. The auditor is casual and friendly. Your own team is waiting near the entrance.', null, [
        ['Tell him it is just routine maintenance.', 1, 'cut', 'He would be told something untrue by your plant, and finding out later damages the plant\'s credibility far more than the defect.'],
        ['Tell him everything you know about the defects, since the client deserves to know.', 2, 'direct', 'The client has a right to the facts, but a trainee is not the person to disclose quality problems and you may get details wrong.'],
        ['Say it is under review and you do not have the details, and leave it there.', 3, 'defer', 'It is honest, but Mr Bhatt will not know the question was asked, and the auditor may come back to it.'],
        ['Say you are not the right person to explain it, offer to bring Mr Bhatt or the quality head to answer, and tell Mr Bhatt about the question straight away.', 4, 'involve', 'The auditor gets an honest answer from someone who can give it, and nobody is surprised.']
      ], 'Be honest about the limit of what you can say, and get the question to the person who can answer.'),
    S('cus-kirana', 'customer', 1, 'Sales intern, FMCG distributor, Indore',
      'A small shop owner, Mr Qureshi, complains that his last delivery was short by two cartons of biscuits. The challan lists them, but he signed without counting. He says he has been a loyal customer for ten years. You visit him every week, and you are not certain what happened in the warehouse. He is one of your oldest outlets, and your supervisor has not heard about the complaint yet.', null, [
        ['Note the details, tell him you will check the loading sheet and driver\'s record with the warehouse, and come back to him within two days.', 4, 'involve', 'He is taken seriously, and the answer will come from records rather than from guesses.'],
        ['Tell him he signed the challan so there is nothing you can do.', 1, 'defer', 'You would turn a ten-year customer away over a signature, and you have not checked whether the cartons were really sent.'],
        ['Promise to send two extra cartons next time at no charge.', 2, 'cut', 'You have committed the distributor\'s stock without authority, and you have not found out what went wrong.'],
        ['Pass the complaint to your supervisor with his name and details and ask him to handle it, since you are only an intern and the loading sheet is not yours.', 3, 'escalate', 'It will be dealt with, but it is a small matter you could have started yourself, and Mr Qureshi hears nothing from you.']
      ], 'Take a complaint seriously, check the facts, and promise a time to come back.'),
    S('cus-menon', 'customer', 2, 'Analyst, consulting firm, Delhi',
      'The client\'s finance head, Mr Menon, emails you directly and asks for the raw data behind your team\'s cost analysis for his own review. Your manager has not mentioned sharing raw data. The file includes other departments\' salary data, and the engagement letter says deliverables go through the engagement manager. Your engagement manager is in another meeting until 4 p.m., and Mr Menon has asked for a reply by the end of the day.', null, [
        ['Send the file, since he is the client\'s finance head.', 1, 'cut', 'You would share salary data of other departments and go around the process in the engagement letter.'],
        ['Strip out the salary columns and send the rest to be helpful.', 2, 'direct', 'It reduces the harm, but you still send client data without your manager\'s knowledge.'],
        ['Reply that you will check and come back shortly, forward the request to your manager with a note about the salary data, and ask how she wants to respond.', 4, 'involve', 'Mr Menon is not ignored, and your manager decides with the facts, including the sensitive columns.'],
        ['Reply that all data requests must go through your engagement manager and give him her email address.', 3, 'escalate', 'It follows the rules, but it puts the work on the client and your manager does not know the request has been made.']
      ], 'When a client asks for something outside your remit, tell them you will check, then tell the person who decides.'),
    S('cus-patch', 'customer', 3, 'Trainee, IT services company, Pune',
      'On a client call, the client\'s IT head, Mr Sinha, blames your team for a server outage, saying, "Your patch caused it". You were not on the patch team, but you know from the incident log that the outage began 20 minutes before the patch went in. Your senior, Rohan, is on the call and says nothing. Mr Sinha is looking at you.', null, [
        ['Show the timeline on screen right now and tell him he is wrong, since the log is clear and every minute of silence will make your team look guilty.', 2, 'direct', 'You may be right on the facts, but contradicting a client in front of others, in a tone he feels, risks a bigger fight than the outage.'],
        ['Say calmly that you want to be accurate, offer to share the incident-log timeline after the call, and ask Rohan to confirm the sequence.', 4, 'involve', 'You do not accept a false claim, you keep the tone calm, and your senior joins in so the answer comes from the team.'],
        ['Apologise on behalf of the team to calm things down.', 1, 'cut', 'You would accept blame that the log does not support, and it will be used against the team in the next conversation.'],
        ['Say that you are a trainee and cannot comment, and stay quiet.', 3, 'defer', 'It avoids a mistake, but it leaves a false claim standing and puts Rohan on the spot.']
      ], 'Correct the facts calmly and with evidence, and bring your senior into the answer.'),

    /* ---------- Teamwork ---------- */
    S('team-neha', 'teamwork', 1, 'Final-year project team member, engineering college, Vellore',
      'In your four-person final-year project team, Neha has missed the last two meetings and has not done her part of the report, which is due in a week. The other two teammates grumble about her in your group chat and suggest removing her name from the report. You know that Neha had some trouble at home last month. Neha is not answering the group chat.', null, [
        ['Go along with removing her name, since she has not contributed.', 1, 'cut', 'You would punish her before anyone asks what is wrong, and it makes the team a place where people hide problems.'],
        ['Message Neha privately to ask if something is wrong, tell her what the team needs and by when, and ask what would help.', 4, 'direct', 'She hears the problem without an audience, and the team may get her section or a plan for it.'],
        ['Do her part yourself without saying anything, so that the report is done on time and the team is not stuck in an argument in the final week.', 2, 'direct', 'The report is finished, but you resent it, she never learns of the problem, and it will happen again.'],
        ['Tell your faculty guide that Neha is not contributing.', 3, 'escalate', 'The guide may help, but Neha is reported before anyone has spoken to her.']
      ], 'Talk to the person first and ask what is wrong, before you go to anyone else.'),
    S('team-restock', 'teamwork', 1, 'Store trainee, supermarket, Ahmedabad',
      'A colleague, Rakesh, keeps leaving his section\'s restocking for the next shift, so your shift starts with extra work. Your shift lead has not noticed. Today it happened again, and another coworker says, "Let us leave his things for him too, so he learns." The two of you started in the same week and get on well. Rakesh is liked by customers and is rarely late, and nobody on your shift has spoken to him about it.', null, [
        ['Leave his restocking undone for the next shift, to teach him a lesson.', 1, 'cut', 'Customers face empty shelves, and the dispute becomes a feud that your lead has to settle.'],
        ['Tell your shift lead what is happening and ask her to speak to him.', 3, 'escalate', 'It works, but you never gave Rakesh the chance to fix it himself.'],
        ['Keep doing the extra restocking without comment and see whether it stops.', 2, 'defer', 'Nothing changes and your resentment builds.'],
        ['Speak to Rakesh at a quiet moment, say what you have noticed and how it affects your shift, and ask him to hand over what is left each day.', 4, 'direct', 'He gets a fair chance to change, and a simple handover removes the cause.']
      ], 'Raise a small problem directly with the person, calmly and with specifics, before involving anyone else.'),
    S('team-handover', 'teamwork', 1, 'Management trainee, power plant, Nagpur',
      'At shift handover, the outgoing trainee, Pooja, gives you a verbal summary but leaves out that a conveyor has been making a grinding noise. You learn of it only an hour later, from an operator. Pooja has left for the day and is probably on the bus home. The conveyor feeds the main furnace line, and the next maintenance round is not until the morning.', null, [
        ['Check the conveyor now, report the noise to maintenance with the time it started, and message Pooja afterwards asking her to include such issues in handovers.', 4, 'involve', 'The fault is looked at before it fails, and Pooja gets feedback without being blamed in public.'],
        ['Tell your supervisor that Pooja did a poor handover.', 2, 'escalate', 'The noise is still not examined, and Pooja is criticised before anyone has asked what she knew.'],
        ['Call Pooja to ask what she knows about the noise, then report it to maintenance.', 3, 'direct', 'It gets the history, but the conveyor waits while you chase one person who may not answer.'],
        ['Do nothing, since the operator knows and it is not your handover to fix.', 1, 'defer', 'A grinding conveyor can fail or injure someone during your shift, and you now know about it.']
      ], 'Deal with the problem first, then give the colleague feedback privately.'),
    S('team-credit', 'teamwork', 2, 'Analyst, consulting firm, Mumbai',
      'In a team meeting your colleague Aditya presents a slide that uses your analysis and says, "I found that." Your manager nods approvingly. Afterwards Aditya says, "We are a team, right?" and smiles. You are the newest person in the team, and you are angry. The meeting had eight people, including the client partner who joined online. The slide took you most of the previous week.', null, [
        ['Say nothing, because credit does not matter at this stage of your career.', 2, 'defer', 'It will happen again, and your manager never learns who does the work.'],
        ['Mention at the next meeting, in passing, "as I showed in my analysis last week", so that the record is put straight without a confrontation.', 3, 'direct', 'It corrects the record, but a pointed remark in front of others puts him on the defensive.'],
        ['Speak to Aditya privately soon, say that you noticed the analysis was presented as his, and ask him to credit you next time.', 4, 'direct', 'He has a chance to put it right quietly, and you have said your piece without a scene.'],
        ['Share your next analysis directly with the manager before Aditya sees it.', 1, 'cut', 'You would work around a colleague, and the team learns that you cannot be trusted with early drafts.']
      ], 'Raise a credit problem privately and factually, and ask for what you want next time.'),
    S('team-queue', 'teamwork', 2, 'Operations analyst, bank, Chennai',
      'Your team is short-staffed in the month-end rush. A teammate, Sunil, is visibly overloaded and making data-entry mistakes. You have finished your own queue. Your team lead, Mrs Pillai, assigned the tasks and has said that "everyone handles their own queue". It is Thursday afternoon, and the batch is due to go out the next morning. Sunil joined the team only three months ago and tends not to ask for help.', null, [
        ['Take part of his batch silently and correct errors as you go.', 3, 'direct', 'The work moves, but Mrs Pillai cannot see the real load and Sunil never learns what is going wrong.'],
        ['Keep to your own queue as the lead said, and check Sunil\'s errors only if they affect you.', 1, 'defer', 'Errors in month-end data reach customers and regulators, and a finished teammate watched them happen.'],
        ['Tell Mrs Pillai that Sunil is making mistakes and cannot cope.', 2, 'escalate', 'It describes him as the problem when the problem is the load, and he did not know you were reporting him.'],
        ['Tell Sunil you have finished and offer to take a batch, and let Mrs Pillai know you have shifted some work so that the queue figures are accurate.', 4, 'involve', 'The work is shared, Sunil is supported, and the lead has the real picture.']
      ], 'Help a struggling colleague openly, and keep the person who allocates the work informed.'),
    S('team-design', 'teamwork', 3, 'Final-year project team member, engineering college, Chennai',
      'Two members of your project team, Imran and Divya, are in a heated disagreement over the design approach. Both ask you to back their side in tomorrow\'s team meeting, and both say they are "sure the others will follow you". The project review is in two weeks. Imran says Divya\'s plan is too slow to build. Divya says Imran\'s plan will not scale and will embarrass the team in front of the examiners.', null, [
        ['Suggest that the team agrees criteria first, then tests both ideas quickly against them, and ask each person to present the strongest point of the other\'s idea.', 4, 'direct', 'The argument moves from people to evidence, and each side has to understand the other.'],
        ['Back Imran, since he is more experienced, to end the argument.', 2, 'defer', 'The argument ends, but Divya is overruled with no test, and the stronger idea might be hers.'],
        ['Tell each of them separately that you agree with them, and say nothing in the meeting.', 1, 'defer', 'Both feel betrayed when the truth appears, and the disagreement is still unresolved.'],
        ['Ask the faculty guide to choose.', 3, 'escalate', 'It settles the matter, but the team learns nothing and may resent a decision made over its head.']
      ], 'Move a disagreement from who is right to how to decide.'),
    S('team-blame', 'teamwork', 3, 'Trainee, IT services company, Kolkata',
      'Your team lead, Naveen, publicly blames the testing group (including your friend Anjali) in a status call for a missed deadline. The delay was actually caused by a late requirement change from your own team. Anjali messages you privately: "Did you know about the change? Please back me." Naveen is known to react badly to correction. The status call had fifteen people on it.', null, [
        ['Tell Anjali the facts and send her the dated change request so she can raise it with Naveen herself.', 3, 'involve', 'Anjali has what she needs, but you stay out of a matter you know the most about.'],
        ['After the call, tell Naveen privately that the testing group was not the cause, show him the dated change request, and suggest he corrects it in the next status call.', 4, 'direct', 'He can correct the record without losing face, and the testing group is cleared.'],
        ['Post the change request in the call chat straight away to correct the record.', 2, 'direct', 'The facts are out, but embarrassing a lead in public turns a correction into a fight.'],
        ['Tell Anjali you saw nothing and stay out of it.', 1, 'defer', 'A friend and a team are blamed for something they did not do, and you knew it.']
      ], 'Correct an unfair blame with facts, privately, and give the person a way to put it right.'),

    /* ---------- Learning ---------- */
    S('learn-visit', 'learning', 1, 'Sales intern, FMCG distributor, Bhopal',
      'After a retailer visit, your supervisor, Mr Verma, tells you that you spent too long on small talk and asked for the order only at the end. You thought the visit went well because the retailer seemed happy, and you feel a little stung. It was your fourth visit with him, and he said nothing about it until you were back in the car. He spoke calmly and without raising his voice.', null, [
        ['Explain why you chose to chat, and say that in this trade relationships matter more than speed and that the retailer was happy with the visit.', 2, 'direct', 'You may be right about relationships, but you turned feedback into an argument and learned nothing from it.'],
        ['Nod, say you will try it, and then carry on as before.', 1, 'cut', 'Mr Verma sees no change, and your reputation for taking feedback is gone.'],
        ['Ask him what he would have done differently in the first five minutes, try it on your next two visits, and tell him how it went.', 4, 'involve', 'You get a specific example, test it, and show him that you act on feedback.'],
        ['Ask a more experienced colleague how she opens an order conversation, and then try it.', 3, 'involve', 'You learn from a good example, but you did not go back to the person who gave the feedback.']
      ], 'Ask for a specific example, try it, and report back.'),
    S('learn-refund', 'learning', 1, 'Customer-support associate, telecom, Jaipur',
      'In your second week, you tell a customer that a refund takes 3 days, when it takes 7. A quality reviewer picks up the call in a sample and marks it as an error. You are asked to attend a 15-minute feedback session. The customer has not complained, and is expecting the money on day 3. The session is with the reviewer and your team leader.', null, [
        ['Attend, ask for the correct rule in writing, say how you will check it next time, and call the customer to correct the timeline today.', 4, 'involve', 'The customer is told before he is disappointed, and you leave with a way to stop repeating the error.'],
        ['Argue that the rule was unclear and that training was poor.', 2, 'defer', 'Even if training was thin, the argument does not help the customer or your next call.'],
        ['Ask to skip the session, since you already know what you did wrong.', 1, 'cut', 'You refuse a chance to learn, and the customer still expects the money on day 3.'],
        ['Accept the feedback and write the correct timelines on a sticky note for your desk, but leave the customer alone since it is the reviewer\'s job to correct calls.', 3, 'direct', 'You fix the habit, but the customer will find out on day 3 and call again, angry.']
      ], 'Use feedback to fix the habit, and also fix the harm already done.'),
    S('learn-deck', 'learning', 2, 'Analyst, consulting firm, Gurugram',
      'Your manager returns your first client deck with "too many words" written across it and 40 comments. You spent the weekend on it. The new version is due tomorrow at noon. A senior colleague who sits next to you says, "Priya always does this; just do what she says and do not take it personally." It is the first time Priya has commented on your work.', null, [
        ['Fix all 40 comments in the order given, one at a time, and send the deck back before noon so that Priya sees you did exactly as she asked.', 3, 'direct', 'It follows instructions, but without seeing the pattern you may fix the details and keep the problem.'],
        ['Group the comments into themes, ask Priya for ten minutes on the three biggest ones, and re-cut the deck around her main message.', 4, 'involve', 'You find what she cares about, and you reshape the deck, not just the wording.'],
        ['Send a short note arguing for your original structure, because the content was right.', 2, 'defer', 'Defending the first draft costs the one day you have, and does not improve the deck.'],
        ['Rebuild the deck your own way without using her comments, to show initiative.', 1, 'cut', 'You would ignore the client-facing person who judges your work, and the deadline is tomorrow.']
      ], 'Look for the pattern in feedback and ask the person what matters most.'),
    S('learn-trial', 'learning', 2, 'Management trainee, packaging plant, Vapi',
      'You were asked to run a small trial of a new packing adjustment. It failed: 15% of packs were rejected. The plant manager says, "At least you tried", and nobody asks any further questions. There is no formal reporting for trials, and you could close it out quietly. The trial used about two hours of line time and a batch of material the plant had set aside for it. You wrote the trial plan yourself.', null, [
        ['Close it quietly, since nobody asked for more.', 2, 'defer', 'The next person will repeat your mistake, and you have no record of what you learned.'],
        ['Repeat the trial straight away with the same settings, to see if it was a fluke.', 3, 'direct', 'It might show the failure was random, but with no change in settings you may waste another batch.'],
        ['Tell the plant manager that the machine is too old for the trial and ask for a budget.', 1, 'escalate', 'You blame the machine with no evidence, and ask for money based on a guess.'],
        ['Write a one-page note on what you changed, what happened and your best guess why, share it with the plant manager and maintenance, and suggest one next trial.', 4, 'involve', 'The failure becomes a record other people can use, and you propose the next step.']
      ], 'A failed trial is only wasted if nobody writes down what it showed.'),
    S('learn-dup', 'learning', 3, 'Trainee, IT services company, Chennai',
      'Imran, a senior developer, finds a bug in code you wrote, which shipped last month after passing review. It caused duplicate entries in a client\'s database. He says it is a common beginner mistake and offers to quietly patch it. The client has not noticed. Your team has a "blameless post-mortem" practice. You joined the company four months ago and want your next appraisal to go well.', null, [
        ['Let Imran patch it quietly, since the client has not noticed.', 2, 'cut', 'The bug is gone, but the duplicates remain in the client\'s data and nobody learns how it got past review.'],
        ['Patch it yourself tonight and tell no one, so it does not look bad.', 1, 'cut', 'You would hide a production fault from your team and the client, and the duplicate records stay.'],
        ['Thank Imran, ask him to show you what went wrong, fix it together or under his review, and raise it at the post-mortem so that others learn and the duplicates are cleaned.', 4, 'involve', 'The defect is fixed, the data is repaired, and the team learns from your mistake.'],
        ['Patch it yourself tonight and tell Imran and your lead tomorrow.', 3, 'direct', 'You own the fix and tell the right people, though you miss the chance to learn from Imran and the data stays dirty.']
      ], 'Treat your own bug as a team learning opportunity, and fix both the code and the damage.'),
    S('learn-rule', 'learning', 3, 'Operations analyst, bank, Bhubaneswar',
      'A new regulation changes how you must classify one type of transaction. The change note is 14 pages, your team has had no training, and the rule applies from Monday. You do not fully understand two sections. Your colleagues say, "We will figure it out as we go", and your manager is too busy for questions. It is Thursday evening and you will be at your desk until about 7.', null, [
        ['Wait for the training and carry on with the old rule until then.', 1, 'defer', 'You would break the new rule from Monday, and every wrong classification has to be reworked.'],
        ['Read the note, list the specific points you are unsure of, test them on five past transactions, and take the list to your manager or compliance for a short answer before Monday.', 4, 'involve', 'You come with a precise question, and the answer arrives before it affects real transactions.'],
        ['Apply your best guess on the unclear sections and say nothing.', 2, 'cut', 'The guess may be right, but nobody can check it, and errors would surface at audit.'],
        ['Ask a senior colleague to walk you through the two sections, and use that until compliance confirms.', 3, 'involve', 'You get a fast answer, but a colleague\'s reading may be wrong, and compliance does not know the sections are unclear.']
      ], 'When the rules change, find the exact point you do not understand and take it to someone who can settle it.'),
    S('learn-layout', 'learning', 3, 'Store trainee, supermarket, Surat',
      'You take over the weekly shelf layout from a colleague who is leaving, with a one-page handover. In your first week, customers complain that fast-moving items are hard to find, and sales in two categories dip. Your manager asks, "What happened?" The previous layout had been in place for two years, and you moved the fast-moving items because the handover note said they should sit lower. Your manager is not angry, just curious.', 'What is the most effective answer?', [
        ['Give her the facts, say which of your changes you think caused it, restore the previous layout for those two categories now, and say what you will test next.', 4, 'direct', 'You show you understand the cause, you stop the loss straight away, and you keep learning.'],
        ['Explain what you changed and that the handover was thin, and ask her whether to restore the old layout.', 3, 'involve', 'It is honest, but pointing at the handover reads as an excuse, and you leave an easy fix waiting for permission.'],
        ['Say it is temporary because customers need time to adjust.', 1, 'defer', 'Sales keep falling while you wait for a theory that you have no evidence for.'],
        ['Copy your colleague\'s old layout exactly without saying why.', 2, 'cut', 'The sales recover, but you do not understand what went wrong, and your manager does not know what you did.']
      ], 'Own the cause, undo the harm quickly, and say what you will test next.')
  ];

  const api = { COMPETENCIES, STYLES, SCENARIOS, QUESTION: Q };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SJT_CONTENT = api;
})(this);
