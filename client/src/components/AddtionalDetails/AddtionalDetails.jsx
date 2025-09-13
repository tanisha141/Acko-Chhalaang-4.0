import Header from "../Header/Header";
import style from "./addtional.details.module.css";
import DatePicker from "react-datepicker";
import { useEffect, useState } from "react";
import calendericon from "./calender.svg"
import noteicon from "./note.svg"
import { OwnDamagePlan1 } from "../OwnDamagePlan/OwnDamagePlan1/OwnDamagePlan1";
import { OwnDamagePlan2 } from "../OwnDamagePlan/OwnDamagePlan2/OwnDamagePlan2";
import { TopProgressBar } from "./TopProgressBar";
import { Pop } from "./Pop";
import axios from "axios";
import { auth } from "./firebase.js"
import { RecaptchaVerifier, signInWithPhoneNumber } from "firebase/auth";
import { DropDownPopup } from "./DropDownPopup";
import { useHistory } from "react-router-dom";
export const AddtionalDetails = () => {


    const id = localStorage.getItem("ackoid");

    const [droppopup, setDropPopup] = useState(false);

    const [username, setUsername] = useState("");
  const [mail, setMail] = useState("")
  const [mobile, setMobile] = useState("")
  const [otp, setOtp] = useState("")
  const [isOtpSent, setIsOtpSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

//  const  configureCaptcha = () => {
//     window.recaptchaVerifier = new firebase.auth.RecaptchaVerifier(
//       "sign-in-button",
//       {
//         'size': "invisible",
//         'callback': (response) => {
//           // reCAPTCHA solved, allow signInWithPhoneNumber.
//           handleClickk();
//           console.log("recaptcha");
//         },
//         defaultCountry:"IN"
//       }
//     );
//   }
  const history=useHistory()

  const ensureRecaptcha = () => {
    if (!window.recaptchaVerifier) {
      window.recaptchaVerifier = new RecaptchaVerifier(
        "recaptcha-container",
        {
          size: "invisible",
          callback: () => {},
          "expired-callback": () => {},
        },
        auth
      );
    }
    return window.recaptchaVerifier;
  };

  const handleSendOtp = async () => {
    setError("");
    if (!mobile || mobile.trim().length < 10) {
      setError("Enter a valid mobile number");
      return;
    }
    setLoading(true);
    try {
      const appVerifier = ensureRecaptcha();
      const phoneNumber = mobile.startsWith("+") ? mobile : `+91${mobile}`;
      const confirmationResult = await signInWithPhoneNumber(
        auth,
        phoneNumber,
        appVerifier
      );
      window.confirmationResult = confirmationResult;
      setIsOtpSent(true);
    } catch (err) {
      setError("Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndContinue = async () => {
    setError("");
    if (!window.confirmationResult) {
      setError("Please request OTP first");
      return;
    }
    if (!otp || otp.length < 4) {
      setError("Enter the OTP");
      return;
    }
    setLoading(true);
    try {
      await window.confirmationResult.confirm(otp);
      const data = {
        username: username,
        email: mail,
        mobile: mobile,
      };
      await axios.patch(`http://localhost:8080/cars/${id}`, data);
      history.push("/final-details");
    } catch (err) {
      setError("Invalid OTP. Try again");
    } finally {
      setLoading(false);
    }
  };





/////////////////////////////////////////////////////

    const [selectDate, setSelectDate] = useState(null);


    const [OtpPopup, setOtpPopup] = useState(false);

    if(OtpPopup){
        return (
            <div>
                <Pop />
            </div>
        )
    }


    return (
      <div className={style.maindiv}>
        {/* <OtpPopup OtpPopup={OtpPopup} setOtpPopup={setOtpPopup} /> */}
        <Header />

        {/* <MoreDetails /> */}

        <div className={style.flexdiv}>
          <div className={style.flexdiv1}>
            <div className={style.detailsmaindiv}>
              <div className={style.topdottedline}>
                {/* <hr className={style.dottedline}/> */}
                <TopProgressBar />
              </div>
              <div className={style.title}>Answer a few more questions</div>
              <div className={style.titlediscription}>
                We ask for minimum information required to issue your policy.
                You can always add additional details like nominee details &
                address post policy issuance
              </div>

              <div className={style.fullnamediv}>
                <input
                  onChange={(e) => {
                    setUsername(e.target.value);
                  }}
                  type="text"
                  placeholder="Full Name"
                  className={style.nameinput}
                />
              </div>

              <div className={style.emaildiv}>
                <input
                  onChange={(e) => {
                    setMail(e.target.value);
                  }}
                  type="email"
                  placeholder="Email"
                  className={style.emailinput}
                />
              </div>

              <div className={style.instuction1}>
                Ensure you never miss out on important policy updates by
                entering you most-used email
              </div>

              <div id="recaptcha-container" style={{position:'absolute', left:'-9999px', width:0, height:0, overflow:'hidden', pointerEvents:'none'}}></div>
              <div className={style.mobilediv}>
                <input
                  value={mobile}
                  onChange={(e)=> setMobile(e.target.value)}
                  type='tel'
                  placeholder="Mobile Number"
                  className={style.mobilinput}
                />
              </div>

              <div className={style.instuction2}>
                OTP will be sent to the given number
              </div>

              <div className={style.dropdowndiv}>
                <select name="test" id="insurance" className={style.dropdown}>
                  <option value="" disabled selected>
                    Previous Insurer
                  </option>
                  <option value="Bharti AXA General Insurance Company Limited">
                    Bharti AXA General Insurance Company Limited
                  </option>
                  <option value="Cholamandalam MS General Insurance Co. Ltd.">
                    Cholamandalam MS General Insurance Co. Ltd.
                  </option>
                  <option value="DHFL General Insurance Limited">
                    DHFL General Insurance Limited
                  </option>
                  <option value="Edelweiss General Insurance Company Limited">
                    Edelweiss General Insurance Company Limited
                  </option>
                  <option value="Future General India Insurance Company Limited">
                    Future General India Insurance Company Limited
                  </option>
                </select>
              </div>
                    {/* Drop down popup for Previuos Insurer */}
              {/* <div className={style.dropdownmaindiv} >
                Previous Insurer
              </div>
              <div className={style.dorpdownpopupdiv} onClick={()=> {setDropPopup(!droppopup)}}>
                  <DropDownPopup droppopup={droppopup}/>
              </div> */}
              <div className={style.new}>
                <p>When should your new policy start?</p>

                <div className={style.startoptions}>
                  <div className={style.tomorrowbtndiv}>
                    <button className={style.tomorrowbtn}>Tomorrow</button>
                  </div>

                  <div className={style.calenderdiv}>
                    <DatePicker
                      className={style.calender}
                      placeholderText="Choose Date"
                      selected={selectDate}
                      onChange={(date) => setSelectDate(date)}
                      dateFormat="dd/MM/yyyy"
                      minDate={new Date()}
                      showYearDropdown
                      scrollableMonthYearDropdown
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className={style.noticediv}>
              <div>
                <div className={style.divnotice}>
                  <div className={style.notic}>
                    You will recieve your policy instantly as you make the
                    payment, and your policy will start at 12 am, from your
                    choosen date.
                  </div>
                  <div className={style.divnoticicon}>
                    <img src={calendericon} alt="" />
                  </div>
                </div>
                <br />
                {/* <hr /> */}
                <hr
                  style={{
                    width: "90%",
                    margin: "auto",
                    color: "#e9eaf2",
                  }}
                />
                <div className={style.divnote}>
                  <div className={style.divnoteicons}>
                    <img src={noteicon} alt="" />
                  </div>
                  <div className={style.note}>
                    <b className={style.fontwidth}>Please note :</b> Previous
                    year policy document is required in case of claim within 30
                    days of the Acko Policy start date
                  </div>
                </div>
              </div>
            </div>

            <div className={style.termsandconditions}>
              <p>
                {" "}
                By tapping on continue I declare that i have provided correct
                details and have read Acko’s <a href="">T&C</a>.
              </p>
            </div>

            <div className={style.continuebtndiv}>
              {!isOtpSent ? (
                <button type="button" disabled={loading} onClick={handleSendOtp} className={style.continuebtn}>
                  {loading ? "Sending..." : "Send OTP"}
                </button>
              ) : (
                <div>
                  <input
                    value={otp}
                    onChange={(e)=> setOtp(e.target.value)}
                    placeholder="Enter OTP"
                    className={style.emailinput}
                  />
                  <button type="button" disabled={loading} onClick={handleVerifyAndContinue} className={style.continuebtn}>
                    {loading ? "Verifying..." : "Verify & Continue"}
                  </button>
                </div>
              )}
              {error && <div style={{color:'#d00', marginTop: 8}}>{error}</div>}
            </div>
          </div>

          <div className={style.flexdiv2}>
            <div>
              <OwnDamagePlan1 />
            </div>

            <div>
              <OwnDamagePlan2 />
            </div>
          </div>
        </div>
      </div>
    );
}
