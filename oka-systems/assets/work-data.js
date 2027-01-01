// Fictional properties. Each reading and decision belongs to one work order.
// Each option is [scope, spending limit, final cost, description].
(() => {
  'use strict';
  const tower = {
    riser: {
      code:'R-06', name:'Water riser', system:'water', floor:6, start:2, hour:2,
      issue:'Night flow', priority:'High', measure:'Flow rate', unit:'L/min',
      note:'At 02:00 the shared line carries 6 L/min more than expected. Check the joint on level six.',
      result:'The technician finds a worn seal. The coupling is intact.',
      choices:[
        ['New seal',240,200,'Keep the coupling and replace the worn seal.'],
        ['New coupling',480,440,'Replace the entire joint, including the seal.']
      ],
      expected:h => [4,3,2,2,2,3,6,10,11,9,6,5,7,8,6,5,6,8,11,12,10,8,6,4][h],
      excess:h => h >= 1 && h < 6 ? 6 : 0
    },
    lift: {
      code:'L-08', name:'Lift doors', system:'lifts', floor:8, start:3, hour:8,
      issue:'Slow doors', priority:'Medium', measure:'Door travel', unit:'s',
      note:'The lift doors take longer to open at level eight. Ask a lift technician to check the track.',
      result:'A worn roller slows the door. The technician has checked the track.',
      choices:[
        ['Single roller',180,160,'Replace the worn roller and check the door travel.'],
        ['Roller set',360,320,'Replace the full set during one longer visit.']
      ],
      expected:() => 4, excess:h => h >= 7 && h < 19 ? (h % 3 === 0 ? 1 : 2) : 0
    },
    panel: {
      code:'E-02', review:true, name:'Lighting panel', system:'electrical', floor:2, start:4, hour:1,
      issue:'Timer drift', measure:'Circuit load', unit:'A',
      note:'The corridor lights stay on the day setting overnight.',
      result:'The lighting timer misses its evening changeover.',
      choices:[
        ['Reset timer',180,160,'Retain the timer and test a new schedule.'],
        ['New timer',320,280,'Install a replacement timer and test both settings.']
      ],
      expected:h => h < 6 || h > 21 ? 0.2 : 0.8, excess:h => h < 6 || h > 21 ? 0.6 : 0
    },
    pump: {
      code:'P-01', name:'Booster pump', system:'water', floor:0, start:12, hour:10,
      issue:'Pump service', measure:'Pressure', unit:'bar',
      note:'Pressure is steady. The scheduled service includes a check for wear on the pump drive.',
      result:'The technician spots wear on one belt. Pressure is still within range.',
      choices:[
        ['One belt',160,140,'Replace the worn belt and test the drive.'],
        ['Belt set',300,280,'Replace both belts during this visit.']
      ],
      expected:h => h < 6 || h > 20 ? 3.1 : (h % 4 ? 3.3 : 3.2), excess:() => 0
    },
    slab: {
      code:'S-10', name:'Balcony slab', system:'structure', floor:10, start:20, hour:14,
      issue:'Joint check', measure:'Joint width', unit:'mm',
      note:'The joint width is stable. Check the sealant at the slab edge before the next maintenance cycle.',
      result:'The edge sealant has started to lift. The joint itself is stable.',
      choices:[
        ['Local patch',200,160,'Reseal the affected section only.'],
        ['Full strip',440,400,'Renew the full length of the edge seal.']
      ],
      expected:h => h < 9 || h > 18 ? 11 : 10, excess:() => 0
    }
  };

  const doors = (floor, place, costs) => ({
    ...tower.lift, floor, place, code:'L-' + String(floor).padStart(2, '0'),
    note:'The lift doors open slowly on this landing. A technician needs to check the track and rollers.',
    choices:tower.lift.choices.map(([title,,,text],i) => [title,...costs[i],text])
  });
  const california = {
    irrigation: {
      code:'I-01', name:'Irrigation main', system:'water', floor:0, place:'Plaza valve house', area:'Plaza', start:2, hour:2,
      issue:'Night flow', priority:'High', measure:'Flow rate', unit:'L/min',
      note:'At 02:00 all zones are off. The main still carries 18 L/min to the courts and shopping plaza.',
      result:'A worn valve seat lets water through when the valve is closed. The body is sound.',
      choices:[
        ['New seat',2880,2400,'Replace the seat and test the existing valve.'],
        ['New valve',4800,4320,'Replace the complete valve and test both branches.']
      ],
      expected:h => h === 5 ? 46 : h === 6 ? 32 : h === 21 ? 38 : 0,
      excess:h => h >= 1 && h < 5 ? 18 : 0,
      allocation:'gardens'
    },
    cooling: {
      code:'C-02', name:'Retail cooling', system:'cooling', floor:3, place:'West anchor', start:3, hour:14,
      issue:'Warm return', priority:'Medium', measure:'Return water', unit:'°C',
      note:'Return water from the shop loop is warm during trading hours. The homes use a separate system.',
      result:'The technician finds a dirty condenser coil. The fan motor also shows early wear.',
      choices:[
        ['Coil clean',1920,1680,'Clean the coil, test air flow and monitor the fan.'],
        ['Clean and fan',3840,3360,'Clean the coil and replace the fan motor during the same visit.']
      ],
      expected:h => h >= 9 && h < 21 ? 12 : 15, excess:h => h >= 12 && h < 18 ? 5 : 0,
      allocation:'retail'
    },
    charger: {
      code:'EV-1', name:'EV charger', system:'parking', floor:0, place:'Parking deck', start:4, hour:8,
      issue:'Charging drop', priority:'Medium', measure:'Test power', unit:'kW',
      note:'A shared charging point delivers less power than expected during its morning test.',
      result:'The charging cable has an intermittent connection. The power unit passes its checks.',
      choices:[
        ['Cable repair',600,480,'Have the technician renew the damaged connector and test the cable.'],
        ['New cable',1800,1500,'Replace the cable and connector as a set.']
      ],
      expected:() => 7.2, excess:h => h >= 7 && h < 11 ? -3.6 : 0,
      allocation:'bays'
    },
    lift: {
      ...doors(4,'North court',[[720,540],[1440,1260]]), start:7,
      allocation:'residential'
    },
    solar: {
      code:'E-01', name:'Solar inverter', system:'electrical', floor:0, place:'South car park', start:5, hour:13,
      issue:'Inverter heat', review:true, measure:'Inverter', unit:'°C',
      note:'The inverter under the solar canopy runs warm through the middle of the day.',
      result:'The inlet filter is clogged. Air flow at the fan is also uneven.',
      choices:[
        ['New filter',1200,900,'Change the filter, clean the vents and check fan speed.'],
        ['Filter and fan',3000,2700,'Fit a new filter and fan in a single visit.']
      ],
      expected:h => Math.round(23 + 14 * Math.max(0, Math.sin((h-6)*Math.PI/14))),
      excess:h => h >= 11 && h < 16 ? 8 : 0,
      allocation:'bays'
    },
    pool: {
      code:'P-01', name:'Pool pump', system:'shared', floor:0, place:'Clubhouse', start:12, hour:10,
      issue:'Pump service', measure:'Pump flow', unit:'L/min',
      note:'Circulation is steady. Check seals during the regular service of the residents’ pool.',
      result:'The shaft seal is worn. The technician also checks the second pump in the pair.',
      choices:[
        ['One seal',1080,900,'Renew the worn seal on the duty pump.'],
        ['Both seals',2160,1800,'Service the duty and standby pumps together.']
      ],
      expected:h => h >= 6 && h < 22 ? 86 : 58, excess:() => 0,
      allocation:'residential'
    },
    joint: {
      ...tower.slab, code:'S-03', name:'Terrace joint', floor:3, place:'East court',
      choices:[
        ['Local patch',720,540,'Reseal the affected terrace edge only.'],
        ['Full strip',1800,1620,'Renew the edge seal along the whole terrace.']
      ],
      allocation:'residential'
    }
  };
  const newYork = {
    tank: {
      code:'W-16', name:'Tank valve', system:'water', floor:16, place:'Roof tank', start:1, hour:7,
      issue:'Slow refill', priority:'High', measure:'Refill time', unit:'min',
      note:'After the morning draw, the roof tank takes eight extra minutes to refill. Check the inlet before the next peak.',
      result:'The inlet valve sticks at half travel. The technician finds wear on the float linkage.',
      choices:[
        ['New linkage',400,320,'Renew the linkage and check that the valve opens fully.'],
        ['Valve assembly',800,720,'Replace the valve, linkage and float together.']
      ],
      expected:h => h >= 6 && h < 10 ? 16 : 12, excess:h => h >= 6 && h < 10 ? 8 : 0
    },
    lift:doors(9,'Level 09',[[200,160],[360,320]])
  };
  const seoul = {
    sump: {
      code:'P-01', name:'Garage pump', system:'water', floor:0, place:'Shared garage', start:3, hour:6,
      issue:'Long pump cycle', priority:'High', measure:'Pump cycle', unit:'min',
      note:'A drain pump below the shared grounds runs longer than expected. All nine blocks use this garage.',
      result:'The strainer is blocked and the level switch responds slowly.',
      choices:[
        ['Clean strainer',1350,1080,'Clear the inlet and retest the switch.'],
        ['Clean and renew',2700,2430,'Clean the strainer and fit a new switch during this visit.']
      ],
      expected:() => 5, excess:h => h >= 4 && h < 9 ? 4 : 0
    },
    lift: {
      ...doors(12,'Block H',[[360,300],[600,540]]), start:6,
      members:120, payer:'Block H'
    }
  };
  const singapore = {
    terrace: {
      code:'I-18', name:'Terrace valve', system:'water', floor:18, place:'Tower A', start:4, hour:6,
      issue:'Low flow', priority:'High', measure:'Flow rate', unit:'L/min',
      note:'The sky garden in Tower A receives too little water on the morning cycle. Check its branch before adjusting the shared supply.',
      result:'Sediment restricts the branch valve. The main supply to both towers is steady.',
      choices:[
        ['Valve flush',440,352,'Flush the affected branch and retest flow.'],
        ['New valve',792,704,'Replace the branch valve and flush the line.']
      ],
      expected:h => h === 6 || h === 18 ? 24 : 0, excess:h => h === 6 ? -9 : 0,
      members:88, payer:'Tower A'
    },
    pool: {
      code:'P-02', name:'Pool pump', system:'electrical', floor:2, place:'Pool deck', start:9, hour:12,
      issue:'High current', priority:'Medium', measure:'Motor load', unit:'A',
      note:'The pool pump draws extra current during daytime circulation. Both towers share the deck.',
      result:'A bearing adds friction to the drive. The motor windings are intact.',
      choices:[
        ['One bearing',704,528,'Renew the worn bearing and test the drive.'],
        ['Bearing pair',1232,1056,'Renew both bearings while the pump is out of service.']
      ],
      expected:h => h >= 8 && h < 18 ? 6.8 : 3.2, excess:h => h >= 8 && h < 18 ? 1.6 : 0
    }
  };
  const australia = {
    drain: {
      code:'D-00', name:'Courtyard drain', system:'water', floor:0, place:'Shared court', start:2, hour:17,
      issue:'Slow drainage', priority:'High', measure:'Drain time', unit:'min',
      note:'Water lingers on the path between the flats and townhouses after rain. Check the common drain.',
      result:'Leaves block the inlet. The basket is bent at one edge.',
      choices:[
        ['Clear inlet',400,320,'Clear the drain, straighten the basket and retest.'],
        ['New basket',720,640,'Clear the drain and fit a new leaf basket.']
      ],
      expected:() => 4, excess:h => h >= 16 && h < 19 ? 7 : 0
    },
    screen: {
      code:'S-04', name:'Terrace screen', system:'structure', floor:4, place:'Flats', start:11, hour:14,
      issue:'Screen travel', priority:'Medium', measure:'Slide time', unit:'s',
      note:'A shared shade screen on the flats sticks as it moves across the terrace. The townhouses have their own shade systems.',
      result:'A worn guide catches on the lower track. The upper guide is sound.',
      choices:[
        ['Lower guide',360,300,'Replace the lower guide and align the screen.'],
        ['Guide pair',600,540,'Renew both guides and test the full travel.']
      ],
      expected:() => 12, excess:h => h > 11 && h < 18 ? 5 : 0,
      members:60, payer:'Flats'
    }
  };

  window.OkaWork = {
    'sao-paulo':{parts:tower, roof:11, homes:40, fund:2000},
    'new-york':{parts:newYork, roof:16, homes:80, fund:3200},
    seoul:{parts:seoul, roof:22, homes:1080, fund:10000},
    california:{parts:california, roof:6, homes:360, shops:24, fund:24000},
    singapore:{parts:singapore, roof:28, homes:176, fund:5000},
    australia:{parts:australia, roof:6, homes:80, fund:2400}
  };
})();
