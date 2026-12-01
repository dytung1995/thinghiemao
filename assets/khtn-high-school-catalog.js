window.addEventListener('DOMContentLoaded',()=>{
  'use strict';

  // Chương trình GDPT 2018. Dùng lại cùng mô phỏng cho các nội dung trùng nhau.
  const topics={
    physics:{
      'Lớp 10 · Động học và động lực học':{
        trackSpeed:'Dùng hai cổng quang điện để đo thời gian xe lăn đi qua một đoạn và tính tốc độ trung bình.',
        waterDrag:'So sánh số chỉ lực kế khi kéo tấm cản ở cùng tốc độ trong khay khô và trong nước.'
      },
      'Lớp 10 · Cân bằng lực và biến dạng':{
        momentForce:'Thay đổi lực, cánh tay đòn và góc tác dụng để khảo sát moment lực.'
      },
      'Lớp 10 · Khối lượng riêng và áp suất chất lỏng':{
        density:'Dùng cân và bình chia độ để xác định khối lượng riêng của vật rắn.',
        pressure:'Thay đổi độ sâu và khối lượng riêng để khảo sát áp suất chất lỏng.',
        fluidProbe:'Dùng đầu dò và áp kế để so sánh áp suất ở các độ sâu khác nhau.'
      },
      'Lớp 11 · Dòng điện và mạch điện':{
        ohm:'Thay đổi hiệu điện thế và đo cường độ dòng điện qua điện trở.',
        wireResistance:'So sánh điện trở khi thay đổi chiều dài, tiết diện và vật liệu dây dẫn.',
        series:'So sánh cường độ dòng điện và hiệu điện thế trong mạch điện trở nối tiếp.',
        parallel:'So sánh cường độ dòng điện và hiệu điện thế trong mạch điện trở song song.'
      },
      'Lớp 12 · Từ trường và cảm ứng điện từ':{
        magnet:'Khảo sát chiều và hình dạng đường sức từ của các nguồn từ trường.',
        inductionLab:'Di chuyển nam châm qua cuộn dây để khảo sát chiều và độ lớn của dòng điện cảm ứng.',
        generatorAC:'Quay cuộn dây trong từ trường để quan sát sự tạo thành dòng điện xoay chiều.'
      },
      'Lớp 12 · Vật lí nhiệt (mở rộng)':{
        liquidExpansionComparison:'So sánh độ dâng của rượu, nước và dầu, liên hệ nguyên tắc chỉ thị nhiệt độ bằng cột chất lỏng.'
      }
    },
    chemistry:{
      'Lớp 10 · Tốc độ phản ứng':{
        catalyst:'So sánh diễn biến phản ứng trong cùng điều kiện khi có và khi không có chất xúc tác.'
      },
      'Lớp 11 · Cân bằng hóa học và chuẩn độ':{
        ph:'Thay đổi pH, quan sát chỉ thị màu và phân loại môi trường acid, trung tính hoặc base.'
      },
      'Lớp 11 · Nitrogen và sulfur':{
        massConservation:'Quan sát kết tủa trắng BaSO₄ khi dùng BaCl₂ nhận biết ion sulfate trong dung dịch Na₂SO₄.'
      },
      'Lớp 12 · Pin điện và điện phân':{
        copperPlating:'Điện phân dung dịch CuSO₄ để mạ đồng lên inox. Quan sát hiện tượng tại hai điện cực.'
      }
    },
    biology:{
      'Lớp 11 · Trao đổi chất và chuyển hóa năng lượng':{
        pondLight:'Thay đổi khoảng cách giữa đèn và rong đuôi chó, rồi so sánh tốc độ tạo bọt oxygen.',
        photosynthesisCO2:'So sánh sự tạo thành tinh bột ở lá khi thay đổi nguồn CO₂ trong quá trình quang hợp.',
        celeryWaterTransport:'Dùng nước màu để theo dõi sự vận chuyển nước qua mạch gỗ và quan sát lát cắt.',
        leafTranspirationBalance:'Dùng cân so sánh lượng nước mất đi ở cây có lá và cây đã bỏ lá.',
        seedRespiration:'So sánh sự tiêu thụ oxygen ở hạt nảy mầm và hạt đã xử lí bằng nước sôi.'
      },
      'Lớp 11 · Cảm ứng ở sinh vật':{
        beanPhototropism:'So sánh hai hướng chiếu sáng để quan sát ngọn cây hướng về nguồn sáng.',
        rootHydrotropism:'So sánh hướng mọc của rễ trong môi trường ẩm đều và khi cấp nước ở một bên.'
      }
    }
  };

  const sources=new Map(khtnCatalog().filter(entry=>entry.key==='khtn').map(entry=>[entry.id,entry]));
  const topicName=group=>group.topicVi.replace(/^Chủ đề \d+:\s*/, '');
  const grade=name=>name.split(' · ')[0];
  for(const [subject,groups] of Object.entries(topics)){
    const catalog=SUBJECT_CATALOG[subject].topics;
    for(const [name,experiments] of Object.entries(groups)){
      let topic=catalog.find(group=>topicName(group)===name);
      if(!topic){
        topic={topicVi:name,topicEn:name,experiments:[]};
        const sameGrade=catalog.findLastIndex(group=>grade(topicName(group))===grade(name));
        catalog.splice(sameGrade<0?catalog.length:sameGrade+1,0,topic);
      }
      for(const [sharedLabId,description] of Object.entries(experiments)){
        const source=sources.get(sharedLabId);
        const id='khtn-'+sharedLabId;
        const entry={id,sharedLabId,ready:true,code:grade(name),
          titleVi:source.title,titleEn:source.title,descVi:description,descEn:description,
          keywords:source.extra.slice(source.grade.length).trim(),thumbImage:source.thumbImage,thumbSvg:source.thumb};
        khtnHighSchoolLabs.set(id,entry);
        topic.experiments.push(entry);
      }
    }
  }
  updateSubjectCounts();
});
