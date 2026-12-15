(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (typeof document !== "undefined") {
    var mountPoint = document.getElementById("quiz-root");
    if (mountPoint) api.mount(mountPoint);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  var LETTERS = ["A", "B", "C", "D"];
  var DAY = 24 * 60 * 60 * 1000;

  var quizzes = {
    1: {
      pass: 6,
      next: "/bootcamp/course/stage-2/",
      nextLabel: "Continue to Stage 2",
      questions: [
        q(1, "Why do we keep a separate cash funding account for crypto?", [
          "Kraken only accepts SoFi accounts",
          "So your crypto money is capped and tracked apart from rent and bills, limiting the damage if something goes wrong",
          "So you never pay any fees",
          "Because it guarantees crypto profits"
        ], 1, "1.1 Why a separate funding account", "/bootcamp/course/stage-1/#lesson-1-1"),
        q(2, "SoFi Checking & Savings is offered through SoFi Bank, N.A. (Member FDIC). What does that mean for crypto you later buy on Kraken?", [
          "Crypto on Kraken is FDIC-insured too",
          "Nothing changes; FDIC covers everything you own",
          "Only the cash deposits at the bank fall under FDIC rules (within limits); crypto held on an exchange is not FDIC-insured",
          "FDIC covers your Kraken account if it is hacked"
        ], 2, "1.3 Open SoFi Checking & Savings", "/bootcamp/course/stage-1/#lesson-1-3"),
        q(3, "Per SoFi’s referral terms at the time of writing, which steps earn the referred person the $25 bonus?", [
          "Open SoFi Checking & Savings through the referral link as your first SoFi product and deposit at least $50 within 25 days",
          "Download the SoFi app and log in once",
          "Set up a $5,000 direct deposit",
          "Buy crypto on Kraken"
        ], 0, "1.3 Open SoFi Checking & Savings", "/bootcamp/course/stage-1/#lesson-1-3"),
        q(4, "Which is the most likely reason a SoFi referral bonus would not pay out?", [
          "You used the iPhone app",
          "You enabled biometrics",
          "You added a savings vault",
          "You did not sign up through the referral link, or SoFi was not your first SoFi product"
        ], 3, "1.3 Open SoFi Checking & Savings", "/bootcamp/course/stage-1/#lesson-1-3"),
        q(5, "When do you enter Kraken referral code gk473257?", [
          "Any time within 6 months by emailing support",
          "Only through the Kraken website after you verify",
          "During account creation in the Kraken app",
          "After your first trade, in settings"
        ], 2, "1.4 Create your Kraken account", "/bootcamp/course/stage-1/#lesson-1-4"),
        q(6, "Before you can deposit USD from a US bank to Kraken, what must be true?", [
          "Nothing, you can deposit right away",
          "Your account must be verified (for US funding: US ID, proof of address, face photo and SSN)",
          "You must already own some crypto",
          "You must own a hardware wallet"
        ], 1, "1.5 Identity verification (KYC)", "/bootcamp/course/stage-1/#lesson-1-5"),
        q(7, "Which Sign-in 2FA option does Kraken recommend as the most phishing-resistant?", [
          "Emailed codes",
          "SMS text codes",
          "Your bank password plus a number",
          "A passkey (phone, keychain or hardware security key)"
        ], 3, "1.6 Lock it down with 2FA", "/bootcamp/course/stage-1/#lesson-1-6")
      ]
    },
    2: {
      pass: 6,
      next: "/bootcamp/course/stage-3/",
      nextLabel: "Continue to Stage 3",
      questions: [
        q(1, "Your monthly crypto budget is $100. How does the separate SoFi ‘envelope’ account help you stick to it?", [
          "It automatically stops all price swings",
          "It increases your Kraken limits",
          "You only fund it with $100, so Kraken can only ever pull from that balance",
          "It removes the need to keep records"
        ], 2, "2.1 Funding rules and budget", "/bootcamp/course/stage-2/#lesson-2-1"),
        q(2, "Which condition applies to funding Kraken by ACH via Plaid?", [
          "The bank account name must match your verified Kraken account name",
          "Any name works if the amount is small",
          "It works from any country",
          "It works in every US state"
        ], 0, "2.2 Link SoFi to Kraken with Plaid", "/bootcamp/course/stage-2/#lesson-2-2"),
        q(3, "You fund Kraken by ACH via Plaid. Which statement matches Kraken’s timing?", [
          "You can withdraw it all immediately",
          "Deposits take 10 business days",
          "Deposits are slower than a wire",
          "It is usually credited within minutes and can be traded, but an equal amount is held from withdrawal for 7 days"
        ], 3, "2.3 Timing and holds", "/bootcamp/course/stage-2/#lesson-2-3"),
        q(4, "SoFi says transfers from a connected bank typically become available at 10 AM ET on the third business day, and a request before 6 PM ET counts as day one. You request on Monday at 2 PM ET. When is it typically available?", [
          "Tuesday 10 AM ET",
          "Wednesday 10 AM ET",
          "Thursday 10 AM ET",
          "Monday 6 PM ET"
        ], 1, "2.3 Timing and holds", "/bootcamp/course/stage-2/#lesson-2-3"),
        q(5, "According to Kraken’s referral article, what must a referred user do within 30 days of creating the account?", [
          "Deposit cash and complete the qualifying trades shown in their app",
          "Buy any amount using a debit card",
          "Trade only stablecoins",
          "Nothing; the bonus is automatic"
        ], 0, "2.4 The Kraken sign-up bonus, explained", "/bootcamp/course/stage-2/#lesson-2-4"),
        q(6, "Kraken says ACH withdrawals to your US bank should arrive within about how long of initiation?", [
          "Two hours",
          "One month",
          "Two business days",
          "Instantly"
        ], 2, "2.3 Timing and holds", "/bootcamp/course/stage-2/#lesson-2-3"),
        q(7, "Which habit best fits a safe first purchase?", [
          "Going all-in on a coin from a DM",
          "A small amount you can afford to lose, after checking the asset, amount and fee screen, with no margin",
          "Borrowing on margin to ‘learn faster’",
          "Buying whatever the pop-up recommends"
        ], 1, "2.5 Your first small purchase", "/bootcamp/course/stage-2/#lesson-2-5")
      ]
    },
    3: {
      pass: 6,
      next: "/bootcamp/course/",
      nextLabel: "Back to the course overview",
      done: true,
      questions: [
        q(1, "You get a text saying ‘Kraken security alert: verify now’ with a link. What do you do?", [
          "Tap the link and log in quickly",
          "Reply with your 2FA code",
          "Ignore the link and open the official app or your bookmarked site directly",
          "Forward it to friends"
        ], 2, "3.1 Know the threats", "/bootcamp/course/stage-3/#lesson-3-1"),
        q(2, "Why does Kraken recommend a passkey over an authenticator app for sign-in?", [
          "Passkeys are phishing-resistant because they only work on Kraken’s real site; typed codes can be handed to a fake site",
          "Passkeys are required by law",
          "Authenticator apps are not supported",
          "Passkeys remove the need for a password manager"
        ], 0, "3.2 Harden your Kraken account", "/bootcamp/course/stage-3/#lesson-3-2"),
        q(3, "Why add more than one 2FA method and keep your Master Key on a different device from your Sign-in 2FA?", [
          "Kraken requires it for trading",
          "So losing or compromising one device does not lock you out or expose both",
          "To make logins slower",
          "To unlock higher limits"
        ], 1, "3.2 Harden your Kraken account", "/bootcamp/course/stage-3/#lesson-3-2"),
        q(4, "When your crypto sits in your Kraken account, who holds it?", [
          "You hold the keys on your phone",
          "SoFi holds it",
          "Nobody holds it",
          "Kraken holds it for you and you access it by logging in"
        ], 3, "3.3 Exchange custody vs self-custody", "/bootcamp/course/stage-3/#lesson-3-3"),
        q(5, "Who should ever see your wallet’s recovery phrase?", [
          "Support staff who ask for it",
          "Nobody; store it offline and never share or photograph it",
          "Anyone who says they work for the wallet company",
          "Your email provider"
        ], 1, "3.3 Exchange custody vs self-custody", "/bootcamp/course/stage-3/#lesson-3-3"),
        q(6, "You change your Kraken password and then add a new withdrawal address. What should you expect?", [
          "Withdrawals to new addresses can be held for up to 24 hours as a security measure",
          "Instant approval",
          "A permanent ban",
          "A bonus"
        ], 0, "3.2 Harden your Kraken account", "/bootcamp/course/stage-3/#lesson-3-2"),
        q(7, "Which statement about sign-up and referral bonuses is correct?", [
          "They are guaranteed forever",
          "They are set by the company, have conditions and deadlines, and can change, so check current terms in the app or site",
          "Anyone on social media can give you a bigger one",
          "They never involve any conditions"
        ], 1, "3.5 Scam lab", "/bootcamp/course/stage-3/#lesson-3-5")
      ]
    }
  };

  function q(n, prompt, choices, answer, lesson, href) {
    return { id: "q" + n, prompt: prompt, choices: choices, answer: answer, lesson: lesson, href: href };
  }

  function grade(quizId, answers) {
    var quiz = quizzes[String(quizId)];
    var missed = [];
    var score = 0;
    quiz.questions.forEach(function (question) {
      if (Number(answers[question.id]) === question.answer) score += 1;
      else missed.push(question);
    });
    return {
      score: score,
      total: quiz.questions.length,
      passed: score >= quiz.pass,
      missed: missed
    };
  }

  function mount(el) {
    var quizId = el.getAttribute("data-quiz");
    var quiz = quizzes[quizId];
    if (!quiz) return;
    var order = quiz.questions.slice();
    var result = document.createElement("div");
    result.className = "result";
    result.setAttribute("aria-live", "polite");
    render();

    function storageKey() { return "belushi-quiz-" + quizId; }

    function readState() {
      try {
        var raw = JSON.parse(localStorage.getItem(storageKey()) || "{}");
        return { fails: raw.fails || 0, lockUntil: raw.lockUntil || 0 };
      } catch (e) {
        return { fails: 0, lockUntil: 0 };
      }
    }

    function writeState(state) {
      try { localStorage.setItem(storageKey(), JSON.stringify(state)); } catch (e) {}
    }

    function locked(state) {
      return state.lockUntil && Date.now() < state.lockUntil;
    }

    function render() {
      var state = readState();
      el.innerHTML = "";
      if (locked(state)) {
        var wait = document.createElement("div");
        wait.className = "prose";
        var remain = state.lockUntil - Date.now();
        var hours = Math.floor(remain / (60 * 60 * 1000));
        var mins = Math.ceil((remain % (60 * 60 * 1000)) / 60000);
        wait.innerHTML = "<h2>Pause for 24 hours</h2><p>This browser has recorded three attempts under 6 of 7. The suggested wait has about " +
          hours + " hr " + mins + " min left. Use that time to review the lessons named on your last result, or <a href=\"/bootcamp/book/\">book the 60-minute session</a> included with the course.</p>";
        el.appendChild(wait);
        return;
      }
      var form = document.createElement("form");
      form.noValidate = true;
      order.forEach(function (question, index) {
        var field = document.createElement("fieldset");
        field.className = "quiz-q";
        var legend = document.createElement("legend");
        legend.textContent = (index + 1) + ". " + question.prompt;
        field.appendChild(legend);
        question.choices.forEach(function (choice, choiceIndex) {
          var label = document.createElement("label");
          label.className = "choice";
          var input = document.createElement("input");
          input.type = "radio";
          input.name = question.id;
          input.value = String(choiceIndex);
          input.required = true;
          var text = document.createElement("span");
          text.textContent = LETTERS[choiceIndex] + ") " + choice;
          label.appendChild(input);
          label.appendChild(text);
          field.appendChild(label);
        });
        form.appendChild(field);
      });
      var actions = document.createElement("div");
      actions.className = "cluster";
      var submit = document.createElement("button");
      submit.className = "btn btn-ink";
      submit.type = "submit";
      submit.textContent = "Score quiz";
      actions.appendChild(submit);
      form.appendChild(actions);
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        var answers = {};
        var missing = null;
        order.forEach(function (question) {
          var selected = form.querySelector("input[name='" + question.id + "']:checked");
          if (!selected && !missing) missing = form.querySelector("fieldset input[name='" + question.id + "']");
          if (selected) answers[question.id] = Number(selected.value);
        });
        if (missing) {
          result.innerHTML = "<p>Answer every question, then score the quiz.</p>";
          missing.focus();
          return;
        }
        var outcome = grade(quizId, answers);
        var stateNow = readState();
        if (!outcome.passed) {
          stateNow.fails += 1;
          if (stateNow.fails >= 3) {
            stateNow.lockUntil = Date.now() + DAY;
            stateNow.fails = 0;
          }
          writeState(stateNow);
        } else {
          writeState({ fails: 0, lockUntil: 0 });
        }
        paintResult(outcome, stateNow);
      });
      el.appendChild(form);
      el.appendChild(result);
    }

    function paintResult(outcome, stateNow) {
      result.innerHTML = "";
      var title = document.createElement("h2");
      title.textContent = outcome.passed
        ? "Passed · " + outcome.score + " of " + outcome.total
        : "Not yet · " + outcome.score + " of " + outcome.total;
      result.appendChild(title);
      var note = document.createElement("p");
      if (outcome.passed && quizzes[quizId].done) {
        note.textContent = "You met the 6 of 7 mark and finished the first course self-check.";
      } else if (outcome.passed) {
        note.textContent = "You met the 6 of 7 mark for this stage.";
      } else if (stateNow.lockUntil && Date.now() < stateNow.lockUntil) {
        note.textContent = "Three attempts landed under 6 of 7. A 24-hour wait is now in effect in this browser. Review the lessons below, then retake. You can also book the included 60-minute session.";
        var book = document.createElement("p");
        var bookLink = document.createElement("a");
        bookLink.href = "/bootcamp/book/";
        bookLink.textContent = "Book your session";
        book.appendChild(bookLink);
        result.appendChild(note);
        result.appendChild(book);
        if (outcome.missed.length) {
          var lockedList = document.createElement("ul");
          lockedList.className = "miss-list";
          outcome.missed.forEach(function (miss) {
            var item = document.createElement("li");
            var link = document.createElement("a");
            link.href = miss.lesson;
            link.textContent = miss.label;
            item.appendChild(link);
            lockedList.appendChild(item);
          });
          result.appendChild(lockedList);
        }
        return;
      } else {
        note.textContent = "Review the lessons below, then retake. Questions will be in a new order. Pass mark is 6 of 7.";
      }
      result.appendChild(note);
      if (outcome.missed.length) {
        var list = document.createElement("ul");
        list.className = "miss-list";
        outcome.missed.forEach(function (question) {
          var item = document.createElement("li");
          var link = document.createElement("a");
          link.href = question.href;
          link.textContent = question.lesson;
          item.appendChild(document.createTextNode("Review "));
          item.appendChild(link);
          item.appendChild(document.createTextNode(". The keyed answer is " + LETTERS[question.answer] + "."));
          list.appendChild(item);
        });
        result.appendChild(list);
      }
      var row = document.createElement("div");
      row.className = "cluster";
      if (outcome.passed) {
        var next = document.createElement("a");
        next.className = "btn btn-ink";
        next.href = quizzes[quizId].next;
        next.textContent = quizzes[quizId].nextLabel;
        row.appendChild(next);
      }
      if (!(stateNow.lockUntil && Date.now() < stateNow.lockUntil)) {
        var again = document.createElement("button");
        again.type = "button";
        again.className = "btn btn-line-ink";
        again.textContent = "Retake";
        again.addEventListener("click", function () {
          order = shuffle(quiz.questions);
          result.innerHTML = "";
          render();
          el.scrollIntoView({ block: "start" });
        });
        row.appendChild(again);
      } else {
        var resume = document.createElement("button");
        resume.type = "button";
        resume.className = "btn btn-line-ink";
        resume.textContent = "Show the wait notice";
        resume.addEventListener("click", function () { render(); });
        row.appendChild(resume);
      }
      result.appendChild(row);
    }

    function shuffle(list) {
      var copy = list.slice();
      for (var i = copy.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = copy[i];
        copy[i] = copy[j];
        copy[j] = tmp;
      }
      return copy;
    }
  }

  return { quizzes: quizzes, grade: grade, mount: mount };
});
