export const labels = {
  login: "로그인",
  logout: "로그아웃",
  waitlist: "예약대기",
  soldOut: "매진",
  complete: "완료",
  confirm: "확인",
  apply: "신청"
};

export const selectors = {
  body: "body",
  departureStation: "input[name='departureStation']",
  arrivalStation: "input[name='arrivalStation']",
  date: "input[name='departureDate']",
  departureTime: "select[name='departureTime']",
  passengers: "select[name='passengerCount']",
  searchButton: "button[type='submit']",
  trainRows: "table tbody tr",
  waitlistAction: `text=${labels.waitlist}`,
  confirmButtons: [
    `role=button[name="${labels.confirm}"]`,
    `role=button[name="${labels.apply}"]`,
    `text=${labels.confirm}`,
    `text=${labels.apply}`
  ]
};
