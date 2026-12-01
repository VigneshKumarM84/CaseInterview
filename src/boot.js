/* Loaded last, after every tool has registered its views. The hash links straight to a tool:
   #drill (maths drill), #peer (peer interview), #peer-screen (candidate screen), #peer-sheet/<case> (printable sheet),
   #behavioural (HR question practice), #behavioural-stories (story bank), #behavioural-sheet/<competency|all> (printable sheet), #aptitude (placement aptitude practice and timed tests), #aptitude/paper/<code> (open a shared aptitude paper), #aptitude/collect (rank result lines from a shared paper), #english (spoken English practice), #sjt (situational judgement practice and timed tests; resumes a timed test in progress),
   #resume (résumé and job-description checker), #resume-build (résumé builder), #defence (résumé and project defence), #gd (group discussion kit: resumes a discussion in progress), #gd-sheet/<brief> (printable kit), #warmup (the guided 10-minute first case), #moves (train one move: the hub) and #moves/<id> (a move's rule or its next set; an unknown id opens the hub),
   #next-round (prepare for my next round: a short plan built from the tools above),
   #cases (the Case interview page: warm-up, maths drill, peer interview and the case library). */
(() => {
  const h = location.hash;
  if (h === '#drill') CaseDrill.open();
  else if (h === '#peer') PeerMock.open();
  else if (h === '#peer-screen') PeerMock.candidate();
  else if (h.startsWith('#peer-sheet/')) PeerMock.sheet(decodeURIComponent(h.slice(12)));
  else if (h === '#behavioural') Behavioural.open();
  else if (h === '#behavioural-stories') Behavioural.stories();
  else if (h.startsWith('#behavioural-sheet/')) Behavioural.sheet(decodeURIComponent(h.slice(19)));
  else if (h.startsWith('#aptitude/paper/')) Aptitude.openPaper((() => { try { return decodeURIComponent(h.slice(16)); } catch { return ''; } })());
  else if (h === '#aptitude/collect') Aptitude.collect();
  else if (h === '#aptitude') Aptitude.open();
  else if (h === '#english') EnglishTool.open();
  else if (h === '#sjt') SJTTool.open();
  else if (h === '#resume') ResumeTool.open();
  else if (h === '#resume-build') ResumeBuilder.open();
  else if (h === '#defence') DefenceTool.open();
  else if (h === '#gd') GDTool.state().run ? GDTool.resume() : GDTool.open();
  else if (h.startsWith('#gd-sheet/')) GDTool.sheet((() => { try { return decodeURIComponent(h.slice(10)); } catch { return ''; } })());
  else if (h === '#warmup') WarmupTool.open();
  else if (h === '#moves') MovesTool.open();
  else if (h.startsWith('#moves/')) MovesTool.openMove((() => { try { return decodeURIComponent(h.slice(7)); } catch { return ''; } })());
  else if (h === '#next-round') NextRoundTool.open();
  else if (h === '#cases') casesPage();
  else home();
})();
