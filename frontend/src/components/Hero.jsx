import { useNavigate } from "react-router-dom";
import InterviewPreview from "./InterviewPreview";

function Hero() {
    const navigate = useNavigate();

    function handleStartInterview() {
        const token = localStorage.getItem("nexhire_token");
        if (token) {
            navigate("/interview/setup");
        } else {
            navigate("/login", {
                state: { from: { pathname: "/interview/setup" } },
            });
        }
    }

    return (
        <section
            className="
                relative
                flex
                min-h-[88svh]
                w-full
                items-center
                overflow-x-clip
                px-4
                pb-10
                pt-20
                sm:px-6
                sm:pb-12
                sm:pt-20
                md:px-8
                lg:px-10
                lg:pb-14
                lg:pt-22
                xl:px-12
            "
        >
            {/* ================= BACKGROUND GLOW ================= */}
            <div
                className="
                    pointer-events-none
                    absolute
                    left-1/2
                    top-[15%]
                    h-[200px]
                    w-[200px]
                    -translate-x-1/2
                    rounded-full
                    bg-black
                    blur-[80px]
                    sm:h-[300px]
                    sm:w-[300px]
                    lg:left-[25%]
                    lg:top-[20%]
                    lg:h-[380px]
                    lg:w-[380px]
                    lg:translate-x-0
                "
            />

            {/* ================= MAIN HERO ================= */}
            <div
                className="
                    relative
                    mx-auto
                    w-full
                    max-w-7xl
                    md:grid
                    md:grid-cols-[0.95fr_1.05fr]
                    md:items-center
                    md:gap-3
                    lg:gap-6
                    xl:gap-8
                "
            >
                {/* =================================================
                    LEFT CONTENT
                    ================================================= */}
                <div
                    className="
                        mx-auto
                        w-full
                        max-w-xl
                        text-center
                        md:mx-0
                        md:pr-2
                        md:text-left
                    "
                >
                    {/* Eyebrow */}
                    <div
                        className="
                            mb-3
                            flex
                            items-center
                            justify-center
                            gap-2
                            md:justify-start
                        "
                    >
                        <span
                            className="
                                h-1.5
                                w-1.5
                                shrink-0
                                rounded-full
                                bg-[#00b88a]
                            "
                        />

                        <span
                            className="
                                text-[9px]
                                font-semibold
                                uppercase
                                tracking-[0.18em]
                                text-[#00b88a]
                            "
                        >
                            AI-Powered Mock Interviews
                        </span>
                    </div>

                    {/* Heading — reduced from clamp(1.5rem,4vw,2rem) / xl:2.4rem */}
                    <h1
                        className="
                            text-[clamp(1.25rem,3vw,1.6rem)]
                            font-semibold
                            leading-[1.12]
                            tracking-[-0.03em]
                            text-[#f5f7fa]
                            sm:text-[1.5rem]
                            lg:text-[1.7rem]
                            xl:text-[1.9rem]
                        "
                    >
                        Train for the Interview.
                        <br />

                        <span
                            className="
                                font-normal
                                italic
                                text-[1rem]
                                text-[#8d98a8]
                                sm:text-[1.1rem]
                                lg:text-[1.15rem]
                            "
                        >
                            Perform like you're ready.
                        </span>
                    </h1>

                    {/* Description */}
                    <p
                        className="
                            mx-auto
                            mt-3
                            max-w-lg
                            text-[11px]
                            leading-5
                            text-[#8d98a8]
                            sm:mt-4
                            sm:text-[12px]
                            sm:leading-[1.6]
                            md:mx-0
                        "
                    >
                        NexHire simulates realistic AI interviews and analyzes
                        your answers, communication, eye contact, and interview
                        behavior to help you become a stronger candidate.
                    </p>

                    {/* ================= BUTTONS ================= */}
                    <div
                        className="
                            mt-4
                            flex
                            flex-col
                            items-center
                            gap-2.5
                            sm:mt-5
                            sm:flex-row
                            sm:justify-center
                            md:justify-start
                        "
                    >
                        <button
                            type="button"
                            onClick={handleStartInterview}
                            className="
                                inline-flex
                                h-8
                                w-fit
                                shrink-0
                                items-center
                                justify-center
                                gap-1.5
                                whitespace-nowrap
                                rounded-md
                                bg-[#00b88a]
                                px-3.5
                                text-[11px]
                                font-semibold
                                leading-none
                                tracking-[-0.01em]
                                text-white
                                transition-all
                                duration-200
                                hover:bg-[#08c99a]
                                active:scale-[0.98]
                            "
                        >
                            Start Mock Interview

                            <span className="text-[11px]">→</span>
                        </button>

                        <a
                            href="#how-it-works"
                            className="
                                inline-flex
                                h-8
                                w-fit
                                shrink-0
                                items-center
                                justify-center
                                whitespace-nowrap
                                rounded-md
                                border
                                border-white/[0.1]
                                px-3.5
                                text-[11px]
                                font-medium
                                leading-none
                                tracking-[-0.01em]
                                text-[#aab4c2]
                                transition-all
                                duration-200
                                hover:border-white/[0.18]
                                hover:bg-white/[0.03]
                                hover:text-white
                            "
                        >
                            See How It Works
                        </a>
                    </div>

                    {/* ================= CAPABILITIES ================= */}
                    <div
                        className="
                            mt-4
                            flex
                            flex-wrap
                            items-center
                            justify-center
                            gap-x-3
                            gap-y-1.5
                            text-[9px]
                            text-[#667386]
                            sm:mt-5
                            sm:gap-x-3.5
                            md:justify-start
                        "
                    >
                        <span>AI Questions</span>
                        <span className="text-[#334052]">•</span>
                        <span>Eye Contact</span>
                        <span className="text-[#334052]">•</span>
                        <span>Voice Analysis</span>
                        <span className="text-[#334052]">•</span>
                        <span>Behavior</span>
                    </div>
                </div>

                {/* =================================================
                    RIGHT INTERVIEW PREVIEW
                    ================================================= */}
                <div
                    className="
                        relative
                        mt-8
                        flex
                        w-full
                        justify-center
                        pb-4
                        md:mt-0
                        md:justify-end
                        md:pb-0
                    "
                >
                    <InterviewPreview />
                </div>
            </div>
        </section>
    );
}

export default Hero;