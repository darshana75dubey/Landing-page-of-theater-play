(function(){
  "use strict";

  /* ---------------------------------------------------------
     In-memory "state" (no backend for this static prototype)
  --------------------------------------------------------- */
  var state = {
    showtimes: [],
    reservations: []
  };

  /* ---------------------------------------------------------
     Security (NFR): sanitize all text inputs against XSS
     before storing them in state.
  --------------------------------------------------------- */
  function sanitize(value){
    var div = document.createElement("div");
    div.textContent = String(value == null ? "" : value);
    return div.innerHTML; // entities-escaped, safe to store/render
  }

  /* ---------------------------------------------------------
     Telemetry Simulation (NFR): log on every primary action.
  --------------------------------------------------------- */
  function logAnalytics(){
    console.log("[Analytics] User interacted with Static Landing Page");
  }

  /* ---------------------------------------------------------
     Showtimes: simulate an async fetch with a loading state,
     then render either data or an empty state.
  --------------------------------------------------------- */
  function fetchShowtimes(){
    // Simulated data source. Set to [] to see the empty state.
    return new Promise(function(resolve){
      setTimeout(function(){
        resolve([
          { time: "5:30 PM", title: "A Midsummer Night's Dream", seatsLeft: 42 },
          { time: "7:45 PM", title: "The Tempest", seatsLeft: 6 },
          { time: "9:30 PM", title: "A Midsummer Night's Dream", seatsLeft: 0 }
        ]);
      }, 900); // simulates a slow 3G connection
    });
  }

  function renderShowtimes(shows){
    var loadingEl = document.getElementById("loading-indicator");
    var contentEl = document.getElementById("showtimes-content");
    var selectEl = document.getElementById("show-select");

    loadingEl.hidden = true;
    contentEl.hidden = false;

    if (!shows || shows.length === 0){
      contentEl.innerHTML =
        '<div class="empty-state">No showtimes found for today. Check back later or contact the box office.</div>';
      return;
    }

    var rows = shows.map(function(show, index){
      var statusClass = show.seatsLeft === 0 ? "seat-status low"
                       : show.seatsLeft <= 10 ? "seat-status low"
                       : "seat-status";
      var seatsLabel = show.seatsLeft === 0 ? "Sold out" : (show.seatsLeft + " left");

      // build the reservation dropdown at the same time
      var opt = document.createElement("option");
      opt.value = String(index);
      opt.textContent = show.time + " — " + show.title
        + (show.seatsLeft === 0 ? " (sold out)" : "");
      if (show.seatsLeft === 0){ opt.disabled = true; }
      selectEl.appendChild(opt);

      return (
        '<tr>' +
          '<td data-label="Time">' + sanitize(show.time) + '</td>' +
          '<td data-label="Play">' + sanitize(show.title) + '</td>' +
          '<td data-label="Seats"><span class="' + statusClass + '">' + sanitize(seatsLabel) + '</span></td>' +
        '</tr>'
      );
    }).join("");

    contentEl.innerHTML =
      '<table class="showtimes">' +
        '<caption>Updated a few moments ago</caption>' +
        '<thead><tr><th scope="col">Time</th><th scope="col">Play</th><th scope="col">Seats</th></tr></thead>' +
        '<tbody>' + rows + '</tbody>' +
      '</table>';

    state.showtimes = shows;
  }

  fetchShowtimes().then(renderShowtimes).catch(function(){
    renderShowtimes([]); // treat a failed fetch as an empty state, not a blank screen
  });

  /* ---------------------------------------------------------
     Reservation form: block invalid submissions, highlight
     offending fields in red, sanitize before storing.
  --------------------------------------------------------- */
  var form = document.getElementById("reservation-form");
  var statusBox = document.getElementById("form-status");

  function setFieldError(input, errorEl, message){
    if (message){
      input.setAttribute("aria-invalid", "true");
      errorEl.textContent = message;
    } else {
      input.removeAttribute("aria-invalid");
      errorEl.textContent = "";
    }
  }

  function validate(){
    var isValid = true;

    var nameInput = document.getElementById("guest-name");
    var nameError = document.getElementById("guest-name-error");
    if (!nameInput.value.trim()){
      setFieldError(nameInput, nameError, "Guest name is required.");
      isValid = false;
    } else {
      setFieldError(nameInput, nameError, "");
    }

    var phoneInput = document.getElementById("guest-phone");
    var phoneError = document.getElementById("guest-phone-error");
    var phonePattern = /^[0-9+\-\s()]{7,15}$/;
    if (!phonePattern.test(phoneInput.value.trim())){
      setFieldError(phoneInput, phoneError, "Enter a valid phone number (7–15 digits).");
      isValid = false;
    } else {
      setFieldError(phoneInput, phoneError, "");
    }

    var showSelect = document.getElementById("show-select");
    var showError = document.getElementById("show-select-error");
    if (!showSelect.value){
      setFieldError(showSelect, showError, "Please select a showtime.");
      isValid = false;
    } else {
      setFieldError(showSelect, showError, "");
    }

    var seatInput = document.getElementById("seat-count");
    var seatError = document.getElementById("seat-count-error");
    var seatVal = Number(seatInput.value);
    if (!seatInput.value || seatVal < 1 || seatVal > 8 || !Number.isInteger(seatVal)){
      setFieldError(seatInput, seatError, "Enter a whole number between 1 and 8.");
      isValid = false;
    } else {
      setFieldError(seatInput, seatError, "");
    }

    return isValid;
  }

  form.addEventListener("submit", function(event){
    event.preventDefault();

    var isValid = validate();
    if (!isValid){
      statusBox.className = "form-status";
      statusBox.textContent = "";
      // move focus to the first invalid field for keyboard/screen-reader users
      var firstInvalid = form.querySelector('[aria-invalid="true"]');
      if (firstInvalid){ firstInvalid.focus(); }
      return;
    }

    var reservation = {
      guestName: sanitize(document.getElementById("guest-name").value.trim()),
      guestPhone: sanitize(document.getElementById("guest-phone").value.trim()),
      show: sanitize(document.getElementById("show-select").value),
      seatCount: Number(document.getElementById("seat-count").value)
    };
    state.reservations.push(reservation);

    logAnalytics(); // primary action completed

    statusBox.className = "form-status success";
    statusBox.textContent = "Reservation saved for " + reservation.guestName + ".";
    form.reset();
  });

})();