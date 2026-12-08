/**
 * Tọa độ phủ chữ (đơn vị PDF points, gốc dưới-trái trang giấy A4) cho 6 biểu mẫu PDF trống chính thức.
 * Toàn bộ tọa độ được đo trực tiếp từ file PDF gốc trong src/assets/pdf-templates/ qua PyMuPDF rawdict.
 */

export const TEMPLATE_URLS = {
  "01": new URL("../../assets/pdf-templates/tpl-01.pdf", import.meta.url).href,
  "02": new URL("../../assets/pdf-templates/tpl-02.pdf", import.meta.url).href,
  "12": new URL("../../assets/pdf-templates/tpl-12.pdf", import.meta.url).href,
  "23": new URL("../../assets/pdf-templates/tpl-23.pdf", import.meta.url).href,
  "34": new URL("../../assets/pdf-templates/tpl-34.pdf", import.meta.url).href,
  "38": new URL("../../assets/pdf-templates/tpl-38.pdf", import.meta.url).href,
};

export const RECEIVING_AGENCY_SHORT = "UBND xã Nghĩa Thành, TP. Hồ Chí Minh";
export const RECEIVING_AGENCY_FULL = "Ủy ban nhân dân xã Nghĩa Thành, Thành phố Hồ Chí Minh";
export const COMMUNE_DISPLAY = "xã Nghĩa Thành";
export const COMMUNE_TITLE = "Xã Nghĩa Thành";
export const PROVINCE_DISPLAY = "Thành phố Hồ Chí Minh";

export const OVERLAY_MAPS = {
  /** STT 01: Tờ khai đăng ký khai sinh (2 trang, W=595.3, H=842.0) */
  "01": {
    pages: 2,
    p0: {
      kinhGui: { x0: 217.1, x1: 540.0, maskX1: 497.5, y: 726.9, size: 12, minSize: 9.5, bold: true },
      requesterName: { x0: 256.0, x1: 551.0, y: 693.1, size: 12.5, minSize: 9.5, bold: true },
      requesterAddress: [
        { x0: 141.0, x1: 552.0, y: 655.2 },
        { x0: 72.0, x1: 552.0, y: 636.3 },
      ],
      requesterIdLines: [
        { x0: 171.7, x1: 551.0, y: 617.4 },
        { x0: 71.3, x1: 551.0, y: 598.4 },
      ],
      relationToChild: { x0: 256.0, x1: 551.0, y: 579.4, size: 12.5, minSize: 9.5 },
      childName: { x0: 171.7, x1: 551.0, y: 541.5, size: 12.5, minSize: 9.5, bold: true },
      childDob: { x0: 195.2, x1: 338.0, y: 522.5, size: 12.5, minSize: 9.5, bold: true },
      childDobWords: [
        { x0: 414.8, x1: 551.0, y: 522.5 },
        { x0: 71.3, x1: 551.0, y: 503.6 },
      ],
      childGender: { x0: 121.4, x1: 196.2, y: 484.6, size: 12.5, minSize: 9.5, align: "center" },
      birthPlace: [
        { x0: 132.9, x1: 551.0, y: 465.7 },
        { x0: 71.3, x1: 551.0, y: 446.7 },
      ],
      motherName: { x0: 229.4, x1: 552.0, y: 408.9, size: 12.5, minSize: 9.5, bold: true },
      fatherName: { x0: 231.9, x1: 552.0, y: 314.1, size: 12.5, minSize: 9.5, bold: true },
      place: { x0: 259.7, x1: 342.2, y: 132.7, size: 11, minSize: 8.5, align: "center" },
      day: { x0: 377.4, x1: 413.1, y: 132.7, size: 11.5, minSize: 9, align: "center" },
      month: { x0: 449.3, x1: 478.5, y: 132.7, size: 11.5, minSize: 9, align: "center" },
      year: { x0: 507.3, x1: 552.8, y: 132.7, size: 11.5, minSize: 9, align: "center" },
    },
    p1: {
      signature: { x0: 355.0, x1: 510.0, maskX0: 382.0, maskX1: 482.5, y: 792.0, size: 12, minSize: 9.5, bold: true, align: "center" },
    },
  },

  /** STT 02: Tờ khai đăng ký kết hôn (2 trang, W=595.3, H=842.0) */
  "02": {
    pages: 2,
    p0: {
      kinhGui: { x0: 206.9, x1: 476.0, maskX1: 447.5, y: 688.5, size: 11.5, minSize: 9, bold: true },
      tableCols: {
        female: { x0: 193.8, x1: 380.7 },
        male: { x0: 380.7, x1: 567.0 },
      },
      tableRows: {
        fullName: { y0: 573.8, y1: 626.0 },
        dob: { y0: 547.5, y1: 573.8 },
        address: { y0: 442.9, y1: 494.9 },
        idDoc: { y0: 390.8, y1: 442.9 },
        times: { y0: 364.3, y1: 390.8 },
      },
      place: { x0: 248.4, x1: 348.0, y: 270.3, size: 10.5, minSize: 8.5, align: "center" },
      day: { x0: 380.6, x1: 415.7, y: 270.3, size: 10.5, minSize: 8.5, align: "center" },
      month: { x0: 445.4, x1: 475.5, y: 270.3, size: 10.5, minSize: 8.5, align: "center" },
      year: { x0: 498.7, x1: 538.6, y: 270.3, size: 10.5, minSize: 8.5, align: "center" },
      femaleSign: { x0: 240.0, x1: 376.0, maskX0: 253.5, maskX1: 364.0, y: 158.3, size: 11.5, minSize: 9, bold: true, align: "center" },
      maleSign: { x0: 412.0, x1: 548.0, maskX0: 425.5, maskX1: 536.5, y: 158.3, size: 11.5, minSize: 9, bold: true, align: "center" },
    },
  },

  /** STT 12: Tờ khai cấp Giấy xác nhận tình trạng hôn nhân (2 trang, W=595.3, H=842.0) */
  "12": {
    pages: 2,
    p0: {
      kinhGui: { x0: 212.3, x1: 546.0, maskX1: 518.5, y: 703.7, size: 12, minSize: 9.5, bold: true },
      requesterName: { x0: 262.5, x1: 544.4, y: 669.9, size: 12.5, minSize: 9.5, bold: true },
      requesterDob: { x0: 204.2, x1: 544.4, y: 649.9, size: 12.5, minSize: 9.5 },
      requesterAddress: [
        { x0: 152.3, x1: 544.4, y: 629.9 },
        { x0: 81.0, x1: 544.4, y: 609.9 },
      ],
      requesterIdLines: [
        { x0: 181.5, x1: 544.4, y: 589.9 },
        { x0: 81.0, x1: 544.4, y: 569.8 },
      ],
      relation: { x0: 418.0, x1: 544.4, y: 549.9, size: 12, minSize: 9.5 },
      subjectName: { x0: 181.5, x1: 544.4, y: 509.8, size: 12.5, minSize: 9.5, bold: true },
      subjectDob: { x0: 204.2, x1: 544.4, y: 489.9, size: 12.5, minSize: 9.5 },
      subjectAddress: [
        { x0: 152.3, x1: 544.4, y: 449.8 },
        { x0: 81.0, x1: 544.4, y: 429.9 },
      ],
      subjectIdLines: [
        { x0: 181.5, x1: 544.4, y: 409.9 },
        { x0: 81.0, x1: 544.4, y: 389.8 },
      ],
      maritalStatus: [
        { x0: 200.9, x1: 544.4, y: 369.9 },
        { x0: 81.0, x1: 544.4, y: 349.9 },
        { x0: 81.0, x1: 544.4, y: 329.8 },
        { x0: 81.0, x1: 544.4, y: 309.9 },
        { x0: 81.0, x1: 544.4, y: 289.9 },
      ],
      purpose: [
        { x0: 372.7, x1: 544.4, y: 269.8 },
        { x0: 81.0, x1: 544.4, y: 249.9 },
        { x0: 81.0, x1: 544.4, y: 229.8 },
        { x0: 81.0, x1: 544.4, y: 209.8 },
        { x0: 81.0, x1: 544.4, y: 189.9 },
      ],
      place: { x0: 322.3, x1: 394.7, y: 135.5, size: 10.5, minSize: 8.5, align: "center" },
      day: { x0: 421.6, x1: 446.6, y: 135.5, size: 11, minSize: 8.5, align: "center" },
      month: { x0: 477.2, x1: 499.7, y: 135.5, size: 11, minSize: 8.5, align: "center" },
      year: { x0: 524.1, x1: 559.3, y: 135.5, size: 11, minSize: 8.5, align: "center" },
    },
    p1: {
      signature: { x0: 348.0, x1: 498.0, maskX0: 371.5, maskX1: 472.5, y: 788.3, size: 12, minSize: 9.5, bold: true, align: "center" },
    },
  },

  /** STT 23: Tờ khai đề nghị trợ cấp hưu trí xã hội (6 trang, W=595.3, H=841.9) */
  "23": {
    pages: 6,
    p0: {
      boxPensionSocial: { x0: 85.1, y0: 389.5, x1: 97.2, y1: 407.6 },
      kinhGui: { x0: 428.7, x1: 556.0, maskX1: 487.0, y: 337.7, size: 12, minSize: 9.5, bold: true },
      applicantName: { x0: 171.5, x1: 550.0, maskX1: 384.0, y: 261.3, size: 13, minSize: 10, bold: true },
      applicantId: { x0: 282.1, x1: 365.5, y: 239.2, size: 10.5, minSize: 8.5, bold: true, align: "center" },
      dobDay: { x0: 149.7, x1: 205.5, y: 195.0, size: 12, minSize: 9.5, align: "center" },
      dobMonth: { x0: 209.8, x1: 272.2, y: 195.0, size: 12, minSize: 9.5, align: "center" },
      dobYear: { x0: 276.8, x1: 318.2, y: 195.0, size: 12, minSize: 9.5, align: "center" },
      residence: { x0: 174.8, x1: 556.0, maskX1: 388.0, y: 172.9, size: 12, minSize: 9 },
      currentAddress: { x0: 271.9, x1: 556.0, maskX1: 412.0, y: 150.9, size: 11.5, minSize: 8.5 },
      contactPhone: { x0: 187.5, x1: 460.0, maskX1: 401.0, y: 128.7, size: 12.5, minSize: 10 },
    },
    p1: {
      guardianName: { x0: 171.5, x1: 550.0, maskX1: 384.0, y: 578.6, size: 12.5, minSize: 10, bold: true },
      guardianPhone: { x0: 187.5, x1: 460.0, maskX1: 386.0, y: 446.0, size: 12.5, minSize: 10 },
      guardianRelation: { x0: 393.6, x1: 556.0, maskX1: 470.0, y: 423.9, size: 12, minSize: 9 },
    },
    p4: {
      boxAge75: { x0: 85.1, y0: 616.8, x1: 97.2, y1: 634.9 },
      boxAge70: { x0: 85.1, y0: 560.0, x1: 97.2, y1: 578.1 },
      receiverName: { x0: 147.0, x1: 550.0, maskX1: 360.0, y: 464.0, size: 12.5, minSize: 10, bold: true },
      receiverId: { x0: 290.3, x1: 356.5, y: 441.9, size: 9.8, minSize: 8, bold: true, align: "center" },
      receiverResidence: { x0: 158.5, x1: 556.0, maskX1: 358.0, y: 375.5, size: 12, minSize: 9 },
      boxCash: { x0: 152.4, y0: 304.3, x1: 164.5, y1: 322.4 },
      boxBank: { x0: 221.3, y0: 279.7, x1: 233.4, y1: 297.8 },
      bankAccountNo: { x0: 220.5, x1: 550.0, maskX1: 364.0, y: 260.1, size: 12.5, minSize: 9.5, bold: true },
      bankHolder: { x0: 189.7, x1: 550.0, maskX1: 389.0, y: 237.9, size: 12.5, minSize: 9.5, bold: true },
      bankName: { x0: 172.7, x1: 550.0, maskX1: 386.0, y: 215.8, size: 12.5, minSize: 9.5 },
    },
    p5: {
      dateLine: { x0: 325.0, x1: 552.0, maskX0: 338.0, maskX1: 536.0, y: 772.2, size: 11.5, align: "center" },
      signatureCenterX: 437.2,
      signatureY: 718.0,
    },
  },

  /** STT 34: Đơn đề nghị cấp GPXD có thời hạn (4 trang, W=595.3, H=841.9) */
  "34": {
    pages: 4,
    p0: {
      kinhGui: { x0: 276.6, x1: 550.0, maskX1: 387.0, y: 611.4, size: 11.5, minSize: 9, bold: true },
      investorLine: { x0: 195.8, x1: 556.0, maskX0: 195.0, maskX1: 438.0, y: 583.2, size: 11.5 },
      investorPhone: { x0: 135.5, x1: 375.0, maskX1: 373.0, y: 526.8, size: 11.5, minSize: 9.5 },
      investorAddressNote: { x0: 56.6, x1: 556.0, y: 512.5, size: 11 },
      lotNo: { x0: 108.7, x1: 223.5, y: 468.7, size: 11, minSize: 8.5, bold: true },
      atPlace: { x0: 76.1, x1: 173.8, y: 440.5, size: 11, minSize: 8.5 },
      ward: { x0: 363.5, x1: 417.0, y: 440.5, size: 10.5, minSize: 9, align: "center" },
      province: { x0: 82.1, x1: 320.0, maskX1: 273.0, y: 426.4, size: 11, minSize: 9 },
      fullSiteFallback: { x0: 76.1, x1: 556.0, maskX0: 75.5, maskX1: 479.0, y: 440.5, size: 11 },
      // Mục 4.1 fallback nếu chọn Công trình cấp III, IV khác
      otherProjectType: { x0: 146.3, x1: 225.0, y: 144.1, size: 10.5, minSize: 8 },
      otherBuildArea: { x0: 164.5, x1: 189.2, y: 114.3, size: 10.5, minSize: 8, align: "center" },
    },
    p1: {
      // Mục 4.1 continuation
      otherTotalFloor: { x0: 488.7, x1: 525.7, y: 783.5, size: 10.5, minSize: 8, align: "center" },
      otherHeight: { x0: 173.5, x1: 188.4, y: 741.2, size: 10.5, minSize: 8, align: "center" },
      otherFloors: { x0: 106.6, x1: 143.5, y: 699.0, size: 10.5, minSize: 8, align: "center" },
      // Mục 4.4 Nhà ở riêng lẻ
      houseLevel: { x0: 143.5, x1: 480.0, maskX1: 202.0, y: 288.6, size: 11.5, minSize: 9, bold: true },
      floor1Area: { x0: 254.9, x1: 279.6, y: 202.3, size: 11.5, minSize: 8.5, bold: true, align: "center" },
      totalFloorArea: { x0: 162.7, x1: 199.7, y: 172.5, size: 11.5, minSize: 8.5, bold: true, align: "center" },
      houseHeight: { x0: 173.5, x1: 190.9, y: 130.2, size: 10.5, minSize: 8, bold: true, align: "center" },
      houseFloorsNote: { x0: 68.0, x1: 550.0, y: 74.0, size: 11, minSize: 9, bold: true },
    },
    p3: {
      durationShort: { x0: 278.6, x1: 389.2, y: 628.4, size: 11.5, minSize: 9, bold: true, align: "center" },
      durationLongSlots: [
        { x0: 278.6, x1: 555.0, maskX1: 426.0, y: 628.4 },
        { x0: 68.0, x1: 555.0, maskX1: 68.0, y: 614.2 },
      ],
      dateLine: { x0: 284.6, x1: 513.0, maskX0: 324.0, maskX1: 472.0, y: 438.9, size: 11, align: "center" },
      signatureCenterX: 398.8,
      signatureY: 350.0,
    },
  },

  /** STT 38: Giấy đề nghị đăng ký hộ kinh doanh (5 trang, W=595.4, H=841.7) */
  "38": {
    pages: 5,
    p0: {
      dateLine: { x0: 330.0, x1: 546.0, maskX0: 349.0, maskX1: 541.5, y: 728.1, size: 12, align: "center" },
      ownerName: { x0: 327.2, x1: 542.0, maskX1: 462.0, y: 640.5, size: 12.5, minSize: 9.5, bold: true },
      dobDay: { x0: 184.5, x1: 205.4, y: 620.4, size: 12, minSize: 9, align: "center" },
      dobMonth: { x0: 212.3, x1: 233.2, y: 620.4, size: 12, minSize: 9, align: "center" },
      dobYear: { x0: 240.2, x1: 280.0, maskX1: 267.0, y: 620.4, size: 12, minSize: 9, align: "center" },
      ownerId: { x0: 248.4, x1: 490.0, y: 580.2, size: 12.5, minSize: 10, bold: true },
      ownerPhone: { x0: 236.3, x1: 306.4, maskX1: 305.8, y: 558.1, size: 11.5, minSize: 10, align: "center" },
    },
    p1: {
      businessNameMaskTop: { x0: 473.0, x1: 540.0, y: 733.5 },
      businessName: { x0: 120.5, x1: 536.9, y: 706.7, size: 13, minSize: 9.5, bold: true },
      addressMaskTop: { x0: 497.0, x1: 540.0, y: 595.9 },
      addressDetail: { x0: 120.5, x1: 536.9, y: 570.8, size: 12.5, minSize: 9 },
      addressWard: { x0: 243.6, x1: 536.1, y: 545.7, size: 12.5, minSize: 9.5 },
      addressProvince: { x0: 344.6, x1: 536.1, y: 520.6, size: 12.5, minSize: 9.5 },
      businessPhone: { x0: 184.5, x1: 372.5, y: 495.5, size: 12.5, minSize: 9.5 },
      tableCols: {
        stt: { x0: 99.5, x1: 141.7 },
        name: { x0: 141.7, x1: 368.6 },
        code: { x0: 368.6, x1: 425.4 },
        main: { x0: 425.4, x1: 524.5 },
      },
      tableRows: [
        { y0: 316.2, y1: 343.0 },
        { y0: 289.5, y1: 316.2 },
        { y0: 262.6, y1: 289.5 },
        { y0: 235.8, y1: 262.6 },
        { y0: 209.1, y1: 235.8 },
        { y0: 182.1, y1: 209.1 },
      ],
      capital: { x0: 320.2, x1: 536.1, y: 140.8, size: 12.5, minSize: 9, bold: true },
    },
    p2: {
      employeesCount: { x0: 299.4, x1: 536.0, y: 561.1, size: 12.5, minSize: 9.5 },
    },
    p3: {
      signatureCenterX: 434.1,
      signatureY: 636.0,
    },
  },
};
